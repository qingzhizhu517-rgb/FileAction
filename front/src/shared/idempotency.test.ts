import { afterEach, expect, it, vi } from "vitest";
import { newIdempotencyKey } from "./idempotency";

afterEach(() => vi.unstubAllGlobals());

it("在没有 randomUUID 的 HTTP 页面使用安全随机数", () => {
  vi.stubGlobal("crypto", { getRandomValues: (bytes: Uint8Array) => { bytes.fill(1); return bytes; } });
  expect(newIdempotencyKey()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

it("没有安全随机数时明确报错", () => {
  vi.stubGlobal("crypto", undefined);
  expect(() => newIdempotencyKey()).toThrow();
});
