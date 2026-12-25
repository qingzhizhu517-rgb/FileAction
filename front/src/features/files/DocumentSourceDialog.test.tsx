import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { SessionContext } from "../../app/session";
import { ApiClient } from "../../shared/api";
import { DocumentSourceDialog } from "./DocumentSourceDialog";

const user = {
  id: "synthetic-user",
  username: "synthetic",
  display_name: "合成",
  revision: 1,
};
const doc = {
  id: "synthetic-document",
  name: "合成.txt",
  revision: 1,
  current_version_id: "version-1",
  retention: "retained" as const,
  parse_status: "ready",
  index_status: "not_requested",
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("文件版本变化后不复用旧版本原文缓存", async () => {
  let calls = 0;
  vi.stubGlobal("fetch", async () =>
    Response.json({
      data: {
        items: [
          { id: "segment", text: ++calls === 1 ? "合成旧原文" : "合成新原文" },
        ],
        next_cursor: null,
      },
    }),
  );
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 15000 } },
  });
  const session = { user, api: new ApiClient(), logout: async () => {} };
  const view = (version: string) => (
    <QueryClientProvider client={cache}>
      <SessionContext.Provider value={session}>
        <DocumentSourceDialog
          doc={{ ...doc, current_version_id: version }}
          close={() => {}}
        />
      </SessionContext.Provider>
    </QueryClientProvider>
  );
  const { rerender } = render(view("version-1"));
  expect(await screen.findByText("合成旧原文")).toBeVisible();
  rerender(view("version-2"));
  expect(await screen.findByText("合成新原文")).toBeVisible();
  expect(calls).toBe(2);
});
