import net from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import pino from "pino";
import { HttpProxyServer, type ConnectUpstream } from "@/server/proxy/http-proxy";
import type { AppState } from "@/server/state";

// Issue #174: Prowlarr's proxy health check pings prowlarr.servarr.com
// through a CONNECT tunnel. The tunnel is an opaque TCP pipe, so the summary
// log (duration, bytes per direction, who hung up) is the only evidence of
// whether a ping reached us and whether upstream answered. These tests route
// the allow-listed host to a local server via the connectUpstream seam.

interface LogLine {
  level: number;
  msg: string;
  [key: string]: unknown;
}

const INFO = 30;
const WARN = 40;

function buildState(): AppState {
  return {
    settings: {
      appApiKey: "test-key",
      proxyPort: 0,
      proxyUsername: "",
      proxyPassword: "",
      indexerTimeoutSeconds: 60,
    },
  } as unknown as AppState;
}

async function listen(server: net.Server): Promise<number> {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("no addr");
  return addr.port;
}

async function grabFreePort(): Promise<number> {
  const probe = net.createServer();
  const port = await listen(probe);
  await new Promise<void>((resolve) => probe.close(() => resolve()));
  return port;
}

async function waitFor<T>(fn: () => T | undefined, timeoutMs = 3000): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = fn();
    if (value !== undefined) return value;
    if (Date.now() > deadline) throw new Error("waitFor timed out");
    await new Promise((r) => setTimeout(r, 10));
  }
}

const cleanups: Array<() => Promise<void> | void> = [];

afterEach(async () => {
  while (cleanups.length) await cleanups.pop()!();
});

async function startProxy(connectUpstream: ConnectUpstream): Promise<{
  port: number;
  logs: LogLine[];
}> {
  const logs: LogLine[] = [];
  const logger = pino({ level: "info" }, { write: (s: string) => logs.push(JSON.parse(s)) });
  let lastErr: unknown;
  for (let attempt = 0; attempt < 5; attempt++) {
    const port = await grabFreePort();
    const proxy = new HttpProxyServer({
      port,
      appPort: 1,
      state: buildState(),
      logger,
      connectUpstream,
    });
    try {
      await proxy.start();
      cleanups.push(() => proxy.stop());
      return { port, logs };
    } catch (err) {
      lastErr = err;
      if ((err as NodeJS.ErrnoException).code !== "EADDRINUSE") throw err;
    }
  }
  throw lastErr;
}

/** Redirects every tunnel to a local port, ignoring the requested host. */
function toLocal(localPort: number): ConnectUpstream {
  return (_host, _port, onConnect) => net.connect({ host: "127.0.0.1", port: localPort }, onConnect);
}

/** Opens a CONNECT tunnel and resolves once the 200 status line arrived. */
function openTunnel(proxyPort: number): Promise<net.Socket> {
  return new Promise((resolve, reject) => {
    const sock = net.connect(proxyPort, "127.0.0.1");
    let buf = "";
    const onData = (chunk: Buffer): void => {
      buf += chunk.toString("latin1");
      const idx = buf.indexOf("\r\n\r\n");
      if (idx < 0) return;
      sock.off("data", onData);
      if (!buf.startsWith("HTTP/1.1 200")) {
        reject(new Error(`unexpected status: ${buf.split("\r\n")[0]}`));
        return;
      }
      resolve(sock);
    };
    sock.on("connect", () => {
      sock.write(
        "CONNECT prowlarr.servarr.com:443 HTTP/1.1\r\nHost: prowlarr.servarr.com:443\r\n\r\n",
      );
    });
    sock.on("data", onData);
    sock.on("error", reject);
    cleanups.push(() => void sock.destroy());
  });
}

function summary(logs: LogLine[]): LogLine | undefined {
  return logs.find((l) => l.msg.startsWith("http-proxy CONNECT tunnel closed"));
}

describe("http-proxy CONNECT tunnel summary log", () => {
  it("logs a normal round trip at info with byte counts and the closing side", async () => {
    const upstream = net.createServer((s) => {
      s.once("data", () => s.end("pong!"));
    });
    const upstreamPort = await listen(upstream);
    cleanups.push(() => new Promise<void>((r) => upstream.close(() => r())));

    const { port, logs } = await startProxy(toLocal(upstreamPort));
    const client = await openTunnel(port);
    client.write("ping");
    client.resume();

    const line = await waitFor(() => summary(logs));
    expect(line.level).toBe(INFO);
    expect(line.msg).toBe("http-proxy CONNECT tunnel closed");
    expect(line).toMatchObject({
      host: "prowlarr.servarr.com",
      port: 443,
      established: true,
      bytesFromClient: 4,
      bytesFromUpstream: 5,
      endedBy: "upstream",
    });
    expect(typeof line.connectMs).toBe("number");
    expect(typeof line.durationMs).toBe("number");
  });

  it("warns when upstream accepted the tunnel but never sent a byte", async () => {
    // Silent upstream: accepts and drains, never answers. resume() is needed
    // so the socket sees EOF and closes, or server.close() would hang.
    const upstream = net.createServer((s) => s.resume());
    const upstreamPort = await listen(upstream);
    cleanups.push(() => new Promise<void>((r) => upstream.close(() => r())));

    const { port, logs } = await startProxy(toLocal(upstreamPort));
    const client = await openTunnel(port);
    client.write("ping");
    client.end();

    const line = await waitFor(() => summary(logs));
    expect(line.level).toBe(WARN);
    expect(line.msg).toBe("http-proxy CONNECT tunnel closed abnormally");
    expect(line).toMatchObject({
      established: true,
      bytesFromClient: 4,
      bytesFromUpstream: 0,
      endedBy: "client",
    });
  });

  it("warns with the error code when the upstream connection fails", async () => {
    const deadPort = await grabFreePort();
    const { port, logs } = await startProxy(toLocal(deadPort));

    const status = await new Promise<string>((resolve, reject) => {
      const sock = net.connect(port, "127.0.0.1");
      let buf = "";
      sock.on("connect", () => {
        sock.write("CONNECT prowlarr.servarr.com:443 HTTP/1.1\r\n\r\n");
      });
      sock.on("data", (c) => (buf += c.toString("latin1")));
      sock.on("close", () => resolve(buf.split("\r\n")[0] ?? ""));
      sock.on("error", reject);
    });
    expect(status).toBe("HTTP/1.1 502 Bad Gateway");

    const line = await waitFor(() => summary(logs));
    expect(line.level).toBe(WARN);
    expect(line).toMatchObject({
      established: false,
      connectMs: null,
      bytesFromUpstream: 0,
      endedBy: "upstream-error",
      error: "ECONNREFUSED",
    });
    expect(logs.some((l) => l.msg === "http-proxy CONNECT upstream error")).toBe(true);
  });
});
