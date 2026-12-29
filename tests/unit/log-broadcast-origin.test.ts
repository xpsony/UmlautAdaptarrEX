import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { IncomingMessage } from "node:http";
import { isOriginAllowed } from "@/server/logging/broadcast";

const KEYS = ["UMLAUTADAPTARREX_WEBUI_PORT"] as const;

function clearEnv(): void {
  for (const k of KEYS) delete process.env[k];
}

beforeEach(clearEnv);
afterEach(clearEnv);

function req(headers: Record<string, string>): IncomingMessage {
  return { headers } as unknown as IncomingMessage;
}

describe("isOriginAllowed", () => {
  it("accepts a missing Origin (non-browser client)", () => {
    expect(isOriginAllowed(req({ host: "example:5005" }))).toBe(true);
  });

  it("accepts same-origin", () => {
    expect(isOriginAllowed(req({ host: "example:5005", origin: "http://example:5005" }))).toBe(
      true,
    );
  });

  it("accepts the default Web UI port (5007) on the same hostname", () => {
    expect(isOriginAllowed(req({ host: "example:5005", origin: "http://example:5007" }))).toBe(
      true,
    );
  });

  it("accepts a remapped Web UI port from UMLAUTADAPTARREX_WEBUI_PORT", () => {
    process.env.UMLAUTADAPTARREX_WEBUI_PORT = "7007";
    expect(isOriginAllowed(req({ host: "example:6005", origin: "http://example:7007" }))).toBe(
      true,
    );
  });

  it("rejects a foreign port", () => {
    expect(isOriginAllowed(req({ host: "example:5005", origin: "http://example:9999" }))).toBe(
      false,
    );
  });

  it("rejects a different hostname", () => {
    expect(isOriginAllowed(req({ host: "example:5005", origin: "http://evil:5007" }))).toBe(false);
  });
});

// Issue #187: the browser opens /ws/logs on the Web UI's own origin and Next
// forwards the upgrade. Fastify then sees its own loopback address as `Host`
// and the address the browser used as `X-Forwarded-Host`.
describe("isOriginAllowed, upgrade forwarded by Next", () => {
  function forwarded(forwardedHost: string, origin: string): boolean {
    return isOriginAllowed(
      req({ host: "127.0.0.1:5005", "x-forwarded-host": forwardedHost, origin }),
    );
  }

  it("accepts the public origin behind an HTTPS reverse proxy", () => {
    expect(forwarded("umlaut.example.com", "https://umlaut.example.com")).toBe(true);
  });

  it("accepts a remapped Web UI port", () => {
    expect(forwarded("192.168.1.5:8080", "http://192.168.1.5:8080")).toBe(true);
  });

  it("ignores an explicit default port in the forwarded host", () => {
    expect(forwarded("umlaut.example.com:443", "https://umlaut.example.com")).toBe(true);
  });

  it("rejects a foreign origin", () => {
    expect(forwarded("umlaut.example.com", "https://evil.example.net")).toBe(false);
  });

  it("rejects the same hostname on a foreign port", () => {
    expect(forwarded("umlaut.example.com", "https://umlaut.example.com:9999")).toBe(false);
  });

  it("rejects an unparsable origin", () => {
    expect(forwarded("umlaut.example.com", "null")).toBe(false);
  });
});
