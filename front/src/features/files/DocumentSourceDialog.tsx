import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "../../app/session";
import { items } from "../../shared/api";
import { ErrorNotice, Modal } from "../../shared/ui";
import type { DocumentItem, SourceSegment } from "../../shared/types";

export function DocumentSourceDialog({
  doc,
  close,
  workspace = false,
}: {
  doc: DocumentItem;
  close: () => void;
  workspace?: boolean;
}) {
  const { user, api } = useSession();
  const [cursor, setCursor] = useState("");
  const segments = useQuery({
    queryKey: [user.id, "document-source", doc.id, doc.current_version_id, cursor],
    queryFn: ({ signal }) =>
      api.request<
        SourceSegment[] | { items: SourceSegment[]; next_cursor: string | null }
      >(
        "/documents/" +
          encodeURIComponent(doc.id) +
          "/segments?limit=20" +
          (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""),
        { signal },
      ),
  });
  return (
    <Modal
      title={workspace ? "文件原文 · " + doc.name : doc.name}
      close={close}
    >
      {segments.error ? (
        <ErrorNotice
          error={segments.error}
          retry={() => void segments.refetch()}
        />
      ) : segments.isPending ? (
        <p role="status">正在读取原文…</p>
      ) : (
        <div className={workspace ? "workspace-source" : "source-text"}>
          {items(segments.data).map((s, i) => (
            <section key={s.id ?? i}>
              <small>{s.location || "原文片段"}</small>
              <p>{s.text}</p>
            </section>
          ))}
          {!items(segments.data).length && (
            <p>暂时没有可读取的原文，请稍后重试。</p>
          )}
          {!Array.isArray(segments.data) && segments.data.next_cursor && (
            <button
              onClick={() =>
                setCursor(
                  !Array.isArray(segments.data)
                    ? (segments.data.next_cursor ?? "")
                    : "",
                )
              }
            >
              下一页原文
            </button>
          )}
          {cursor && <button onClick={() => setCursor("")}>回到第一页</button>}
        </div>
      )}
    </Modal>
  );
}
