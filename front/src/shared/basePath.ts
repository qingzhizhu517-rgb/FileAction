export function normalizeBasePath(baseUrl: string): string {
  if (!baseUrl || baseUrl === "/") return "";
  const withLeading = baseUrl.startsWith("/") ? baseUrl : "/" + baseUrl;
  return withLeading.endsWith("/") ? withLeading.slice(0, -1) : withLeading;
}

export function joinBasePath(baseUrl: string, path: string): string {
  const base = normalizeBasePath(baseUrl);
  const normalized = path.startsWith("/") ? path : "/" + path;
  return base + normalized;
}

export const BASE_PATH = normalizeBasePath(import.meta.env.BASE_URL || "/");

export function appPath(path: string): string {
  return joinBasePath(BASE_PATH || "/", path);
}
