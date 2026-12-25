import { expect, it } from "vitest";
import { joinBasePath, normalizeBasePath } from "./basePath";

it("支持根路径和子路径部署前缀拼接", () => {
  expect(normalizeBasePath("/")).toBe("");
  expect(normalizeBasePath("/fileaction/")).toBe("/fileaction");
  expect(normalizeBasePath("fileaction")).toBe("/fileaction");
  expect(joinBasePath("/", "/intro/")).toBe("/intro/");
  expect(joinBasePath("/", "/api/v1")).toBe("/api/v1");
  expect(joinBasePath("/fileaction/", "/intro/")).toBe("/fileaction/intro/");
  expect(joinBasePath("/fileaction/", "/api/v1")).toBe("/fileaction/api/v1");
  expect(joinBasePath("/fileaction/", "files")).toBe("/fileaction/files");
});
