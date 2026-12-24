import { readdirSync } from "node:fs";
import { join } from "node:path";

import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createSessionValue, SESSION_COOKIE } from "./auth";

const jar = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (jar.value ? { value: jar.value } : undefined) }),
}));
vi.mock("./catalog", () => ({
  getSongs: () => Promise.reject(new Error("library read")),
  getSong: () => Promise.reject(new Error("library read")),
}));

const APP = join(import.meta.dirname, "..");
const routes = readdirSync(join(APP, "api"), { recursive: true, encoding: "utf8" }).filter((f) =>
  f.endsWith("route.ts"),
);
const METHODS = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"];
type Handler = (request: NextRequest, context: unknown) => Promise<Response>;

/** Every handler, called directly: the middleware never runs here. */
async function callAll(cookie?: string): Promise<{ name: string; status: number }[]> {
  const results = [];
  for (const file of routes) {
    const route = (await import(join(APP, "api", file))) as Record<string, Handler>;
    for (const method of METHODS.filter((m) => m in route)) {
      const request = new NextRequest("http://localhost/api", {
        method,
        ...(cookie ? { headers: { cookie: `${SESSION_COOKIE}=${cookie}` } } : {}),
      });
      const params = Promise.resolve({ songId: "x", stem: "full", jobId: "x" });
      const response = await route[method]!(request, { params });
      results.push({ name: `${method} ${file}`, status: response.status });
    }
  }
  return results;
}

beforeEach(() => {
  process.env.KARAOKE_PASSCODE = "sing-it";
});
afterEach(() => {
  delete process.env.KARAOKE_PASSCODE;
  jar.value = undefined;
});

describe("without the middleware", () => {
  it("every API route refuses a request with no session or a forged one", async () => {
    const none = await callAll();
    expect(none.length).toBeGreaterThanOrEqual(15);
    expect(none.filter((r) => r.status !== 401)).toEqual([]);
    const forged = await callAll(`${Date.now() + 60_000}.${"0".repeat(64)}`);
    expect(forged.filter((r) => r.status !== 401)).toEqual([]);
  });

  it("every API route lets a real session through", async () => {
    const results = await callAll(await createSessionValue());
    expect(results.filter((r) => r.status === 401)).toEqual([]);
  });

  it("pages go to the login page before the library is read", async () => {
    const { default: Library } = await import("../page");
    const { default: SingPage } = await import("../sing/[songId]/page");
    const sing = () => SingPage({ params: Promise.resolve({ songId: "x" }) });
    await expect(Library()).rejects.toMatchObject({
      digest: expect.stringContaining("/login") as string,
    });
    await expect(sing()).rejects.toMatchObject({
      digest: expect.stringContaining("/login") as string,
    });

    jar.value = await createSessionValue();
    await expect(Library()).rejects.toThrow("library read");
    await expect(sing()).rejects.toThrow("library read");
  });
});
