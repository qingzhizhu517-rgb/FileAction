import { useInfiniteQuery } from "@tanstack/react-query";
import type { ApiClient } from "../../shared/api";
import type { DocumentItem } from "../../shared/types";

type DocumentPage = {
  items: DocumentItem[];
  next_cursor?: string | null;
  has_more?: boolean;
  total?: number;
};

/** 文件列表的筛选和游标分页；请求取消由 React Query 管理。 */
export function useDocuments(api: ApiClient, userId: string, search: string, category: string) {
  return useInfiniteQuery({
    queryKey: [userId, "documents", search, category],
    initialPageParam: "",
    queryFn: async ({ signal, pageParam }): Promise<DocumentPage> => {
      const parameters = new URLSearchParams();
      if (search) parameters.set("q", search);
      if (category) parameters.set("category", category);
      if (pageParam) parameters.set("cursor", pageParam);
      const suffix = parameters.size ? "?" + parameters.toString() : "";
      const page = await api.request<DocumentItem[] | DocumentPage>(
        "/documents" + suffix,
        { signal },
      );
      return Array.isArray(page) ? { items: page, total: page.length } : page;
    },
    getNextPageParam: (page) => page.next_cursor || undefined,
  });
}
