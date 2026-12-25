import { Link } from "react-router";
import { ErrorNotice, Modal } from "../../shared/ui";
import type { ContextPreview, WorkspaceFact, WorkspaceMessage } from "../../shared/types";

type SelectionUpdate = {
  factIds: string[];
  historyMessageIds: string[];
};

type Props = {
  preview: ContextPreview;
  allFacts?: WorkspaceFact[];
  allHistory?: WorkspaceMessage[];
  busy: boolean;
  error: unknown;
  generationReady: boolean;
  embedQueryConsent: boolean;
  onConsentChange: (consent: boolean) => void;
  onUpdateSelection?: (selection: SelectionUpdate) => void;
  onClose: () => void;
  onConfirm: () => void;
};

export function ContextPreviewDialog({
  preview,
  allFacts,
  allHistory,
  busy,
  error,
  generationReady,
  embedQueryConsent,
  onConsentChange,
  onUpdateSelection,
  onClose,
  onConfirm,
}: Props) {
  const includedFactIds = preview.manifest.facts.map((f) => f.id);
  const includedHistoryIds = preview.manifest.history.map((m) => m.id);
  const selectableFacts = allFacts && allFacts.length > 0 && onUpdateSelection ? allFacts : undefined;
  const selectableHistory = allHistory && allHistory.length > 0 && onUpdateSelection ? allHistory : undefined;

  function toggleFact(factId: string, checked: boolean) {
    if (!onUpdateSelection) return;
    const nextFactIds = checked
      ? [...new Set([...includedFactIds, factId])]
      : includedFactIds.filter((id) => id !== factId);
    onUpdateSelection({ factIds: nextFactIds, historyMessageIds: includedHistoryIds });
  }

  function toggleAllHistory(checked: boolean) {
    if (!onUpdateSelection || !selectableHistory) return;
    const nextHistoryIds = checked ? selectableHistory.slice(-12).map((m) => m.id) : [];
    onUpdateSelection({ factIds: includedFactIds, historyMessageIds: nextHistoryIds });
  }

  return (
    <Modal
      className="context-preview-modal"
      title={
        preview.manifest.kind === "generate_artifact"
          ? "开始起草前确认范围"
          : "开始理解前确认范围"
      }
      close={() => {
        if (!busy) onClose();
      }}
    >
      <div className="context-preview">
        <div className="preview-scroll">
        <div className="preview-scope-banner">
          <span className="preview-scope-badge">外发前可见可控</span>
          <span>由你决定哪些个人背景与历史对话随本次请求发送</span>
        </div>
        {error != null && <ErrorNotice error={error} />}
        {generationReady &&
        preview.manifest.model.domain &&
        preview.manifest.model.name ? (
          <p>
            文启会依据下列内容理解这份文件；这些内容将发送至{" "}
            <strong>{preview.manifest.model.domain}</strong> 的{" "}
            {preview.manifest.model.name}。本地临时保存不等于云端模型不可见。
          </p>
        ) : (
          <p className="preview-blocked" role="status">
            <strong>当前没有可用的模型服务。</strong>
            这里只会展示将要使用的范围，并没有可发送的对象；提交后请求会停留在等待队列，不会产生解读结果。
            请先在
            <Link to="/settings">账号设置</Link>
            中确认模型配置，或由部署方提供模型服务。
          </p>
        )}
        {preview.manifest.retrieval_mode === "hybrid" &&
          preview.manifest.embedding && (
            <section>
              <h3>独立查询向量外发</h3>
              <p>
                本次查询及授权范围内的派生检索词会发至{" "}
                <strong>{preview.manifest.embedding.domain}</strong> 的{" "}
                {preview.manifest.embedding.model}（
                {preview.manifest.embedding.dimensions}维）。
              </p>
              <p>
                查询：{preview.manifest.query_embedding_authorization?.query}
                ；最多{" "}
                {preview.manifest.query_embedding_authorization?.max_requests}{" "}
                次批量、
                {preview.manifest.query_embedding_authorization?.max_queries}{" "}
                条查询、
                {preview.manifest.query_embedding_authorization?.max_characters}{" "}
                字符、
                {
                  preview.manifest.query_embedding_authorization
                    ?.request_seconds
                }{" "}
                秒。结果只覆盖命中片段。
              </p>
              <label>
                <input
                  type="checkbox"
                  checked={embedQueryConsent}
                  onChange={(e) => onConsentChange(e.target.checked)}
                />
                同意将本次查询及授权上下文内的派生检索词发送给 Embedding 服务
              </label>
            </section>
          )}
        <h3>本次目标</h3>
        <p>{preview.manifest.goal || "未设定"}</p>
        <h3>本次问题</h3>
        <p>{preview.manifest.message}</p>
        <h3>文件原文</h3>
        {preview.manifest.documents.map((d) => (
          <section key={d.document_version_id}>
            <h4>{d.name}</h4>
            {d.segments.map((s, i) => (
              <blockquote key={s.segment_id ?? i}>
                <small>{s.location ?? "原文片段"}</small>
                <p>{s.text}</p>
              </blockquote>
            ))}
          </section>
        ))}
        <h3>已确认背景</h3>
        {selectableFacts ? (
          <div className="preview-scope-list">
            {selectableFacts.map((f) => {
              const checked = includedFactIds.includes(f.id);
              return (
                <label key={f.id} className={"preview-scope-item" + (checked ? "" : " is-excluded")}>
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={checked}
                    onChange={(e) => toggleFact(f.id, e.target.checked)}
                  />
                  <span>
                    {f.text}
                    <small>{checked ? "随本次请求发送" : "保留在本地，不随本次请求发送"}</small>
                  </span>
                </label>
              );
            })}
          </div>
        ) : preview.manifest.facts.length ? (
          preview.manifest.facts.map((f) => <p key={f.id}>{f.text}</p>)
        ) : (
          <p>本次不发送背景。</p>
        )}
        <h3>历史消息</h3>
        {selectableHistory && (
          <label className="preview-scope-toggle">
            <input
              type="checkbox"
              disabled={busy}
              checked={includedHistoryIds.length > 0}
              onChange={(e) => toggleAllHistory(e.target.checked)}
            />
            <span>
              {includedHistoryIds.length > 0
                ? `已包含最近 ${includedHistoryIds.length} 条历史对话上下文`
                : "不发送历史对话，仅依据当前问题与文件理解"}
            </span>
          </label>
        )}
        {preview.manifest.history.length ? (
          preview.manifest.history.map((m) => <p key={m.id}>{m.text}</p>)
        ) : (
          <p>本次不发送历史消息。</p>
        )}
        <p>
          预计 {preview.manifest.estimated_tokens} tokens · 范围：
          {typeof preview.manifest.coverage === "string"
            ? preview.manifest.coverage
            : JSON.stringify(preview.manifest.coverage)}
        </p>
        <p>
          预览有效至 {new Date(preview.expires_at).toLocaleTimeString()}
          ；内容变化后需重新预览。
        </p>
        </div>
        <div className="modal-actions preview-footer">
          <button disabled={busy} onClick={onClose}>
            取消
          </button>
          <button
            className="primary"
            disabled={
              busy ||
              !generationReady ||
              (preview.manifest.retrieval_mode === "hybrid" &&
                !embedQueryConsent)
            }
            onClick={onConfirm}
          >
            {!generationReady
              ? "模型未配置，暂不能开始"
              : preview.manifest.kind === "generate_artifact"
                ? "同意发送并起草成果"
                : "开始本次理解"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
