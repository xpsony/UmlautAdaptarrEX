import net from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import pino from "pino";
import type { AppState } from "@/server/state";

// Issue #182: a slow search (~120 s) outlived the client's own timeout. The
// client closed the connection, and the proxy then wrote the response to the
// dead socket. With no `error` listener left on that socket, the EPIPE became
// an uncaught exception and restarted the whole process.
//
// undici is mocked so the test controls when the "search" finishes.
const { mockRequest } = vi.hoisted(() => ({ mockRequest: vi.fn() }));
vi.mock("undici", () => ({ request: mockRequest }));

const { HttpProxyServer } = await import("@/server/proxy/http-proxy");

const STATE = {
  settings: {
    appApiKey: "test-key",
    proxyPort: 0,
    proxyUsername: "",
    proxyPassword: "",
    userAgent: "UmlautAdaptarrEX/test",
    indexerTimeoutSeconds: 60,
  },
} as unknown as AppState;

async function startProxy(): Promise<{ port: number; stop: () => Promise<void> }> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 5; attempt++) {
    const probe = net.createServer();
    await new Promise<void>((resolve) => probe.listen(0, "127.0.0.1", resolve));
    const addr = probe.address();
    if (!addr || typeof addr === "string") throw new Error("no addr");
    const port = addr.port;
    await new Promise<void>((resolve) => probe.close(() => resolve()));
    const proxy = new HttpProxyServer({
      port,
      appPort: 1,
      state: STATE,
      logger: pino({ level: "silent" }, { write: () => {} }),
    });
    try {
      await proxy.start();
      return { port, stop: () => proxy.stop() };
    } catch (err) {
      lastErr = err;
      if ((err as NodeJS.ErrnoException).code !== "EADDRINUSE") throw err;
    }
  }
  throw lastErr;
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

async function waitFor(check: () => boolean): Promise<void> {
  for (let i = 0; i < 100 && !check(); i++) await sleep(10);
  if (!check()) throw new Error("condition not reached");
}

/** A response that only arrives when `release()` is called. */
function deferredResponse(): { release: () => void } {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  mockRequest.mockImplementation(async () => {
    await gate;
    return {
      statusCode: 200,
      headers: { "content-type": "application/xml" },
      body: (async function* () {
        yield Buffer.alloc(256 * 1024, "x");
      })(),
    };
  });
  return { release };
}

describe("http-proxy: client gone before the search finished (#182)", () => {
  let proxy: Awaited<ReturnType<typeof startProxy>> | undefined;
  const uncaught: unknown[] = [];
  const onUncaught = (err: unknown): void => {
    uncaught.push(err);
  };

  beforeEach(() => {
    uncaught.length = 0;
    mockRequest.mockReset();
    process.on("uncaughtException", onUncaught);
  });

  afterEach(async () => {
    process.off("uncaughtException", onUncaught);
    await proxy?.stop();
  });

  it("does not crash when the client resets the connection mid-search", async () => {
    const { release } = deferredResponse();
    proxy = await startProxy();
    const client = net.connect(proxy.port, "127.0.0.1");
    client.on("error", () => {});
    await new Promise<void>((r) => client.on("connect", () => r()));
    client.write(
      "GET http://indexer.example.com/api?t=tvsearch HTTP/1.1\r\nHost: indexer.example.com\r\n\r\n",
    );
    await waitFor(() => mockRequest.mock.calls.length === 1);

    client.resetAndDestroy();
    await sleep(50);
    release();
    await sleep(150);

    expect(uncaught).toEqual([]);
  });

  it("aborts the request to the search once the client has gone", async () => {
    deferredResponse();
    proxy = await startProxy();
    const client = net.connect(proxy.port, "127.0.0.1");
    client.on("error", () => {});
    await new Promise<void>((r) => client.on("connect", () => r()));
    client.write(
      "GET http://indexer.example.com/api?t=tvsearch HTTP/1.1\r\nHost: indexer.example.com\r\n\r\n",
    );
    await waitFor(() => mockRequest.mock.calls.length === 1);

    client.destroy();
    const opts = mockRequest.mock.calls[0]?.[1] as { signal?: AbortSignal };
    await waitFor(() => opts.signal?.aborted === true);
    expect(opts.signal?.aborted).toBe(true);
    expect(uncaught).toEqual([]);
  });
});
