import { expect, it } from "vitest";
import { joinBasePath, normalizeBasePath } from "./basePath";

it("支持根路径和子路径部署前缀拼接", () => {
  expect(normalizeBasePath("/")).toBe("");
  expect(normalizeBasePath("/fillaction/")).toBe("/fillaction");
  expect(normalizeBasePath("fillaction")).toBe("/fillaction");
  expect(joinBasePath("/", "/intro/")).toBe("/intro/");
  expect(joinBasePath("/", "/api/v1")).toBe("/api/v1");
  expect(joinBasePath("/fillaction/", "/intro/")).toBe("/fillaction/intro/");
  expect(joinBasePath("/fillaction/", "/api/v1")).toBe("/fillaction/api/v1");
  expect(joinBasePath("/fillaction/", "files")).toBe("/fillaction/files");
});
