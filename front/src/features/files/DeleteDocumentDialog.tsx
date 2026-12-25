import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "../../app/session";
import { ErrorNotice, Modal } from "../../shared/ui";
import type { DocumentItem } from "../../shared/types";

type DeletionImpact = {
  revision: number;
  impact_hash: string;
  workspaces: unknown[];
  answers: unknown[];
  artifacts: unknown[];
  indexes: unknown[];
};

export function DeleteDocumentDialog({
  doc,
  close,
  done,
}: {
  doc: DocumentItem;
  close: () => void;
  done: () => void;
}) {
  const { api, user } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const query = useQuery({
    queryKey: [user.id, "deletion-impact", doc.id],
    queryFn: ({ signal }) =>
      api.request<DeletionImpact>(
        "/documents/" + encodeURIComponent(doc.id) + "/deletion-impact",
        { signal },
      ),
  });
  async function confirm(currentImpact: DeletionImpact) {
    if (!currentImpact) return;
    setBusy(true);
    setError(undefined);
    try {
      await api.request("/documents/" + encodeURIComponent(doc.id), {
        method: "DELETE",
        body: {
          expected_revision: currentImpact.revision,
          impact_hash: currentImpact.impact_hash,
          confirmed: true,
        },
      });
      done();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title="删除文件"
      close={() => {
        if (!busy) close();
      }}
    >
      {query.isPending ? (
        <p role="status">正在计算删除影响…</p>
      ) : query.error ? (
        <ErrorNotice error={query.error} />
      ) : (
        <>
          <p>删除后将撤销此文件的读取、检索和进行中的运行。</p>
          <p>
            受影响工作区：{query.data?.workspaces?.length ?? 0}；回答：
            {query.data?.answers?.length ?? 0}；成果：
            {query.data?.artifacts?.length ?? 0}；索引：
            {query.data?.indexes?.length ?? 0}
          </p>
          <p>
            衍生内容可能仍包含个人信息，将按删除合同一并处理；独立用户编辑成果不会静默删除。
          </p>
          {error != null && <ErrorNotice error={error} />}
          <button
            className="primary"
            disabled={busy}
            onClick={() => {
              if (query.data) void confirm(query.data);
            }}
          >
            {busy ? "正在删除…" : "确认删除文件"}
          </button>
        </>
      )}
    </Modal>
  );
}
