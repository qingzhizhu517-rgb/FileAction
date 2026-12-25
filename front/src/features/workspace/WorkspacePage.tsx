import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router";
import { MessageCircle, ArrowLeft, MoreHorizontal } from "lucide-react";
import { useSession } from "../../app/session";
import { ApiError, items } from "../../shared/api";
import { useWorkspaceRun } from "./useWorkspaceRun";
import { AnswerResult } from "./AnswerResult";
import { ChatAnswer } from "./ChatAnswer";
import { ContextPreviewDialog } from "./ContextPreviewDialog";
import { WorkspaceMaterials } from "./WorkspaceMaterials";
import { WorkspaceRunStatus } from "./WorkspaceRunStatus";
import { DocumentSourceDialog } from "../files/DocumentSourceDialog";
import { ClarificationPanel, type Clarification } from "./ClarificationPanel";
import { ConfirmActionSuggestions } from "../actions/ConfirmActionSuggestions";
import { SessionNotes } from "./SessionNotes";
import { NextStepPanel } from "./NextStepPanel";
import { MemoryLibrary } from "./MemoryLibrary";
import { WorkspaceArtifacts } from "./WorkspaceArtifacts";
import type { Candidate, RunResult } from "./useWorkspaceRun";
import "./workspace-run.css";
import "./reading-workspace.css";
import { ErrorNotice, Modal } from "../../shared/ui";
import { Markdown } from "../../shared/Markdown";
import type {
  Configuration,
  ContextPreview,
  DocumentItem,
  Workspace,
  WorkspaceFact,
  WorkspaceMessage,
} from "../../shared/types";

export function WorkspacePage() {
  const { id = "" } = useParams();
  return <WorkspaceContent key={id} id={id} />;
}
function WorkspaceContent({ id }: { id: string }) {
  const { user, api } = useSession();
  const cache = useQueryClient();
  const navigate = useNavigate();
  const key = [user.id, "workspace", id];
  const base = "/workspaces/" + encodeURIComponent(id);
  const workspace = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => api.request<Workspace>(base, { signal }),
  });
  const [messagesChanging, setMessagesChanging] = useState(false);
  const configuration = useQuery({
    queryKey: [user.id, "config"],
    queryFn: ({ signal }) =>
      api.request<Configuration>("/config", { signal }),
  });
  const generationReady = configuration.data?.generation?.configured === true;
  const messages = useQuery({
    queryKey: [...key, "messages", workspace.data?.revision],
    enabled: workspace.data !== undefined && !messagesChanging,
    queryFn: ({ signal }) =>
      api.request<{ items: WorkspaceMessage[]; next_cursor: string | null }>(
        base + "/messages",
        { signal },
      ),
  });
  const [goalDraft, setGoalDraft] = useState<string>();
  const [titleDraft, setTitleDraft] = useState<string>();
  const [text, setText] = useState("");
  const [view, setView] = useState<"insight" | "chat">("insight");
  const [latestInsight, setLatestInsight] = useState<{ result: RunResult; snapshot: Pick<ContextPreview, "manifest"> }>();
  const [embedQueryConsent, setEmbedQueryConsent] = useState(false);
  const [factText, setFactText] = useState("");
  const [editingFact, setEditingFact] = useState<WorkspaceFact>();
  const [removeFact, setRemoveFact] = useState<WorkspaceFact>();
  const [ending, setEnding] = useState(false);
  const [showSession, setShowSession] = useState(false);
  const [showMemories, setShowMemories] = useState(false);
  const [continueAction, setContinueAction] = useState(false);
  const [readingComplete, setReadingComplete] = useState(false);
  const [notesCandidates, setNotesCandidates] = useState<Candidate[]>([]);
  const [requestKind, setRequestKind] = useState<"interpret" | "generate_artifact">("interpret");
  const [source, setSource] = useState<DocumentItem>();
  const [preview, setPreview] = useState<ContextPreview>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const composer = useRef<HTMLTextAreaElement>(null);
  const [clarifications, setClarifications] = useState<{ runId: string; items: Clarification[] }>();
  const supplementLock = useRef(false);
  const w = workspace.data;
  const generation = useWorkspaceRun(api, id, w?.revision);
  useEffect(() => { setLatestInsight(undefined); }, [w?.revision]);
  const previousInsight = useQuery({
    queryKey: [...key, 'previous-insight', w?.revision, items(messages.data).map(message => message.run_id).join(',')],
    enabled: view === 'insight' && !latestInsight && !!w && !messages.isPending && generation.snapshot?.manifest.kind === 'chat',
    queryFn: async ({ signal }) => {
      const ids = [...new Set(items(messages.data).filter(message => message.role === 'assistant' && message.run_id).map(message => message.run_id!))].reverse().slice(0, 12);
      for (const runId of ids) {
        try {
          const result = await api.request<RunResult>('/runs/' + encodeURIComponent(runId) + '/result', { signal });
          if (result.context && result.context.kind !== 'chat' && result.context.workspace_id === id && result.context.workspace_revision === w?.revision) return { result, snapshot: { manifest: result.context } };
        } catch (error) { if (signal.aborted) throw error; }
      }
      return null;
    },
  });
  const insight = latestInsight ?? previousInsight.data;
  const recoveredRun = useRef("");
  // StrictMode 的首次清理会取消恢复请求；再次挂载必须允许读取缓存中的运行。
  useEffect(() => () => { recoveredRun.current = ""; }, []);
  useEffect(() => {
    if (!w || messagesChanging || messages.isPending || generation.run || generation.submitting || generation.error != null) return;
    const last = items(messages.data).filter(message => message.role === "assistant" && message.run_id).at(-1);
    if (!last?.run_id) return;
    const signature = `${w.revision}:${last.run_id}`;
    if (recoveredRun.current === signature) return;
    recoveredRun.current = signature;
    void generation.resume(last.run_id);
  }, [messages.data, messagesChanging, messages.isPending, w?.revision, generation.run, generation.submitting, generation.error]);
  useEffect(() => {
    if (!generation.result) return;
    if (generation.snapshot && generation.snapshot.manifest.kind !== 'chat') setLatestInsight({ result: generation.result, snapshot: generation.snapshot });
    if (generation.snapshot?.manifest.message) setText(value => value.trim() === generation.snapshot?.manifest.message ? "" : value);
    const answer = generation.result.envelope;
    setNotesCandidates(answer.memory_candidates);
    void cache.invalidateQueries({ queryKey: [...key, "messages"] });
    const entries = [
      ...answer.questions.map(text => ({ text, kind: "question" as const })),
      ...answer.unknowns.map(text => ({ text, kind: "unknown" as const })),
    ];
    setClarifications({ runId: generation.result.run_id, items: entries.filter((entry, index) => entries.findIndex(other => other.text.trim() === entry.text.trim()) === index).map((entry, index) => ({ ...entry, id: `${generation.result!.run_id}-${index}` })) });
  }, [generation.result]);
  async function perform(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await action();
    } catch (e) {
      setError(e);
      if (e instanceof ApiError && e.status === 409) {
        setPreview(undefined);
        await workspace.refetch();
      }
    } finally {
      setBusy(false);
    }
  }
  async function mutate(
    path: string,
    method: string,
    body: Record<string, unknown>,
    preserveClarifications = false,
  ) {
    if (!preserveClarifications) setClarifications(undefined);
    setReadingComplete(false);
    generation.invalidate();
    setMessagesChanging(true);
    setPreview(undefined);
    await cache.cancelQueries({ queryKey: [...key, "messages"] });
    cache.removeQueries({ queryKey: [...key, "messages"] });
    try {
      await api.request(base + path, {
        method,
        body: { ...body, expected_revision: w!.revision },
      });
    } finally {
      // A failed response may still follow a server-side change. Re-read the
      // domain revision before enabling its separate messages cache.
      const refreshed = await workspace.refetch();
      setMessagesChanging(false);
      if (refreshed.error) throw refreshed.error;
    }
  }
  async function historyForPreview() {
    const response = await messages.refetch();
    if (response.error) throw response.error;
    // 服务端每次预览最多接受12条、48,000字符；从最近消息保留连续上下文。
    const chosen: WorkspaceMessage[] = [];
    let length = 0;
    for (const message of items(response.data).slice(-12).reverse()) {
      if (length + message.text.length > 48000) break;
      chosen.unshift(message); length += message.text.length;
    }
    return chosen.map(message => message.id);
  }
  function chooseDraft(kind: string) {
    setRequestKind("generate_artifact"); setReadingComplete(false); setPreview(undefined);
    setText(kind === "自定义草稿" ? "请沿用刚才的文件、已确认背景和交流，为我起草：" :
      `请沿用本次文件、已确认背景和交流，整理一份${kind}。使用已确认信息，未知内容留待核实，不补写个人经历或宣称已经完成外部动作。`);
    composer.current?.focus();
  }
  async function supplementOperation<Result>(action: () => Promise<Result>): Promise<Result> {
    if (supplementLock.current || busy || generation.active || w?.status !== "active") throw new ApiError(409, "WORKSPACE_BUSY", "请等待当前操作完成后再补充。");
    supplementLock.current = true;
    setBusy(true);
    setPreview(undefined);
    try { return await action(); } catch (failure) {
      if (failure instanceof ApiError && failure.status === 409) await workspace.refetch();
      throw failure;
    } finally { supplementLock.current = false; setBusy(false); }
  }
  async function clarificationPreview(message: string) {
    if (!w) return;
    if (goalDraft !== undefined) throw new ApiError(409, "GOAL_NOT_UPDATED", "请先更新本次目标，或取消目标修改。");
    await supplementOperation(async () => {
      setRequestKind("interpret"); setEmbedQueryConsent(false);
      const historyIds = await historyForPreview();
      setPreview(await api.request<ContextPreview>(base + "/context-preview", { method: "POST", body: {
        expected_revision: w.revision, kind: "interpret", message, retrieval_mode: "full_text",
        fact_ids: (w.facts ?? []).map(fact => fact.id), history_message_ids: historyIds,
      } }));
    });
  }
  if (workspace.isPending)
    return (
      <main className="page" role="status">
        正在打开本次工作区…
      </main>
    );
  if (workspace.error || !w)
    return (
      <main className="page">
        <ErrorNotice
          error={workspace.error}
          retry={() => void workspace.refetch()}
        />
      </main>
    );
  return (
    <main className="workspace-page">
      <header className="workspace-heading">
        <div>
          <Link to="/files" className="workspace-back">
            <ArrowLeft size={14} /> 文件空间
          </Link>
          <h1>{w.title || "未命名工作区"}</h1>
        </div>
        <div className="workspace-heading-actions">
          <details className="session-options">
            <summary aria-label="会话选项" title="会话选项"><MoreHorizontal size={20} aria-hidden="true" /><span className="sr-only">会话选项</span></summary>
            <div>
              <button onClick={() => setShowSession(true)}>本次对话沉淀</button>
              <button
                disabled={busy || w.status === "ending"}
                onClick={() => setTitleDraft(w.title)}
              >
                修改标题
              </button>
              <span className="workspace-badge">
                {w.status === "ending"
                  ? "结束处理中 · 请继续结束以重试清理"
                  : "仅本次 · 临时工作区"}
              </span>
              <button disabled={busy} onClick={() => setEnding(true)}>
                结束本次
              </button>
            </div>
          </details>
        </div>
      </header>
      {error != null &&
        !preview &&
        !removeFact &&
        !ending &&
        titleDraft === undefined && <ErrorNotice error={error} />}
      <div className="workspace-grid">
        <WorkspaceMaterials documents={w.documents} onOpen={setSource} />
        <section className="workspace-conversation">
          <header>
            <h2>
              <MessageCircle size={18} /> 文件解读
            </h2>
          </header>
          <nav className="workspace-view-tabs" aria-label="工作区视图">
            <button type="button" aria-current={view === "insight" ? "page" : undefined} onClick={() => setView("insight")}>文件洞察</button>
            <button type="button" aria-current={view === "chat" ? "page" : undefined} onClick={() => { setReadingComplete(false); setRequestKind("interpret"); setView("chat"); }}>和文启对话</button>
          </nav>
          <div className="workspace-thread">
            {view === "chat" && (messagesChanging ? (
              <p role="status">正在更新上下文并重新核对消息…</p>
            ) : messages.error ? (
              <ErrorNotice
                error={messages.error}
                retry={() => void messages.refetch()}
              />
            ) : messages.isPending ? (
              <p role="status">正在读取本次消息…</p>
            ) : items(messages.data).length ? (
              <div className="conversation-history" aria-label="对话记录">{items(messages.data).filter(m => !(generation.result && m.role === "assistant" && m.run_id === generation.result.run_id && (m.text === generation.result.envelope.summary || m.text === [generation.result.envelope.summary, ...generation.result.envelope.questions.filter(q => !generation.result!.envelope.summary.includes(q))].join("\n\n")))).map((m) => (
                <article
                  key={m.id}
                  className={
                    "workspace-message " +
                    (m.role === "user" ? "from-user" : "")
                  }
                >
                  <small>{m.role === "user" ? "你" : "文启 · 模型回复"}</small>
                  {m.role === "assistant" ? <Markdown text={m.text} /> : <p>{m.text}</p>}
                </article>
              ))}</div>
            ) : !generation.run && !generation.submitting ? (
              <article className="chat-agent-turn"><div className="chat-avatar" aria-hidden="true">启</div><div className="chat-agent-content"><small>文启</small><p>文件已准备好。你希望我先帮你了解什么，或完成什么？</p></div></article>
            ) : null)}
            {view === "chat" && generation.active && generation.snapshot?.manifest.message && <article className="workspace-message from-user pending-message"><small>你</small><p>{generation.snapshot.manifest.message}</p></article>}
            <WorkspaceRunStatus generation={generation} />
            {generation.active && generation.draft && <article className="chat-agent-turn streaming-answer" aria-label="文启正在回复"><div className="chat-avatar" aria-hidden="true">启</div><div className="chat-agent-content"><small>文启 · 正在生成，内容待核对</small><Markdown text={generation.draft} /></div></article>}
            {view === "chat" && generation.result && generation.snapshot && <ChatAnswer answer={generation.result.envelope} snapshot={generation.snapshot} />}
            {view === "insight" && insight && (
              <><AnswerResult
                answer={insight.result.envelope}
                snapshot={insight.snapshot}
                showUnknowns={!clarifications?.items.length || readingComplete}
              />
              {insight.result.envelope.questions.length > 0 && <section className="insight-followup"><h3>接下来需要你的回答</h3>{insight.result.envelope.questions.map((question, index) => <p key={index}>{question}</p>)}<button type="button" onClick={() => { setView("chat"); setReadingComplete(false); }}>去对话中回答</button></section>}
              {insight.result.envelope.action_candidates.length > 0 && <section className="insight-followup"><h3>可以考虑的下一步</h3><ul>{insight.result.envelope.action_candidates.map(item => <li key={item.id}>{item.text}</li>)}</ul></section>}
              <NextStepPanel continuing={continueAction} complete={readingComplete} disabled={busy || generation.active}
                choose={() => setContinueAction(true)} finish={() => { setReadingComplete(true); setContinueAction(false); setRequestKind("interpret"); setPreview(undefined); }}
                resume={() => { setReadingComplete(false); setRequestKind("interpret"); }} notes={() => setShowSession(true)} draft={chooseDraft} />
              {continueAction && !readingComplete && insight.result.envelope.action_candidates.length > 0 && <details className="suggested-actions"><summary>将建议整理为行动记录</summary><ConfirmActionSuggestions key={insight.result.run_id} workspaceId={id} runId={insight.result.run_id}/></details>}
              <button type="button" className="primary open-chat" onClick={() => { setView("chat"); setReadingComplete(false); setRequestKind("interpret"); }}>继续和文启对话</button>
              </>
            )}
            {view === "insight" && clarifications && clarifications.items.length > 0 && <details className="optional-clarifications" open={clarifications.items.length <= 3} hidden={readingComplete}>
              <summary>查看待核实与可补充内容（{clarifications.items.length}）</summary><ClarificationPanel
              key={clarifications.runId}
              items={clarifications.items}
              disabled={busy || generation.active || w.status !== "active"}
              operations={{
                confirmAnswer: (question, answer, factId) => supplementOperation(async () => {
                  const combined = `问题：${question}\n用户确认回答：${answer}`;
                  await mutate("/facts" + (factId ? "/" + encodeURIComponent(factId) : ""), factId ? "PATCH" : "POST", { text: combined, confirmed: true }, true);
                  const current = cache.getQueryData<Workspace>(key);
                  const fact = current?.facts?.find(value => value.text === combined);
                  if (!fact) throw new ApiError(502, "FACT_NOT_CONFIRMED", "未能确认回答已加入，请重新读取本次背景。");
                  return fact.id;
                }),
                upload: file => supplementOperation(async () => {
                  if (!file.size || file.size > 10 * 1024 * 1024) throw new ApiError(413, "FILE_TOO_LARGE", "请选择非空且不超过10 MiB的补充材料。");
                  if (!/\.(txt|md|markdown|csv|tsv|json|xml|html|htm|log|pdf|doc|docx|ppt|pptx|pps|ppsx|xls|xlsx|xlsm)$/i.test(file.name)) throw new ApiError(422, "FILE_UNSUPPORTED", "请选择支持的文档、演示文稿、表格或文本文件。");
                  if ((w.documents?.length ?? 0) >= 20) throw new ApiError(422, "DOCUMENT_LIMIT", "本次材料最多20份，请先移除不需要的补充材料。");
                  const form = new FormData(); form.set("file", file); form.set("retention", "temporary"); form.set("consent_to_store", "false");
                  const doc = await api.request<DocumentItem>("/documents", { method: "POST", body: form });
                  if (doc.parse_status !== "ready" || !doc.current_version_id) throw new ApiError(422, "MATERIAL_NOT_READY", "补充材料未完成解析，未加入本次判断。");
                  return doc;
                }),
                attach: doc => supplementOperation(async () => {
                  const current = cache.getQueryData<Workspace>(key) ?? w;
                  const versions = (current.documents ?? []).map(value => value.current_version_id);
                  if (versions.some(version => !version) || !doc.current_version_id) throw new ApiError(409, "DOCUMENT_VERSION_MISSING", "材料版本不可用，请重新读取工作区。");
                  await mutate("/documents", "PUT", { document_version_ids: [...new Set([...versions, doc.current_version_id])] }, true);
                }),
                remove: doc => supplementOperation(async () => {
                  const current = cache.getQueryData<Workspace>(key) ?? w;
                  const remaining = (current.documents ?? []).filter(value => value.id !== doc.id);
                  if (remaining.some(value => !value.current_version_id)) throw new ApiError(409, "DOCUMENT_VERSION_MISSING", "材料版本不可用，请重新读取工作区。");
                  await mutate("/documents", "PUT", { document_version_ids: remaining.map(value => value.current_version_id) }, true);
                }),
                preview: clarificationPreview,
              }}
            /></details>}
            {view === "insight" && <WorkspaceArtifacts workspaceId={id} runId={generation.result?.run_id} />}

          </div>
          {!readingComplete && <>{view === "insight" && <div className="conversation-start">
            <h3>这份文件，对现在的你意味着什么？</h3>
          </div>}
          {requestKind === "generate_artifact" && (
            <div className="draft-mode-banner" role="status">
              <span>当前模式：沿用已确认上下文起草可编辑产物</span>
              <button type="button" onClick={() => { setRequestKind("interpret"); setPreview(undefined); }}>
                切回普通理解
              </button>
            </div>
          )}
          <form
            className="workspace-composer"
            onSubmit={(e) => {
              e.preventDefault();
              void perform(async () => {
                setEmbedQueryConsent(false);
                const historyIds = await historyForPreview();
                setPreview(
                  await api.request<ContextPreview>(base + "/context-preview", {
                    method: "POST",
                    body: {
                      expected_revision: w.revision,
                      kind: view === "chat" && requestKind === "interpret" ? "chat" : requestKind,
                      message: text.trim(),
                      retrieval_mode: "full_text",
                      fact_ids: (w.facts ?? []).map((f) => f.id),
                      history_message_ids: historyIds,
                    },
                  }),
                );
              });
            }}
          >
            <label htmlFor="workspace-question">本次问题</label>
            <textarea
              id="workspace-question"
              aria-label="本次问题"
              ref={composer}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setPreview(undefined);
              }}
              placeholder={view === "chat" ? "输入你的问题或回复…" : "例如：这份文件和我有关系吗？我需要注意什么？"}
              rows={3}
              maxLength={4000}
            />
            <div>
              <small>
                {goalDraft !== undefined
                  ? "目标尚未更新，请先更新目标后再预览。"
                  : requestKind === "generate_artifact"
                    ? "你已选择继续行动；先查看成果草稿的外发范围，再确认生成。"
                    : "先看看文启将依据哪些内容理解这份文件，再决定是否发送。"}
              </small>
              <button
                className="primary"
                aria-label="预览外发内容"
                disabled={
                  busy ||
                  generation.active ||
                  goalDraft !== undefined ||
                  w.status !== "active"
                }
              >
                {view === "chat" ? "发送" : "开始理解"}
              </button>
            </div>
          </form></>}
        </section>
        <aside className="workspace-context">
          <section>
            <span className="eyebrow">THIS SESSION</span>
            <h2>本次目标</h2>
            <label className="sr-only" htmlFor="workspace-goal">
              本次目标
            </label>
            <textarea
              id="workspace-goal"
              value={goalDraft ?? w.goal ?? ""}
              onChange={(e) => {
                setGoalDraft(e.target.value);
                generation.invalidate();
                setPreview(undefined);
              }}
              rows={3}
              maxLength={2000}
              placeholder="可选：你希望理解或完成什么"
            />
            <button
              disabled={
                busy || w.status === "ending" || goalDraft === undefined
              }
              onClick={() =>
                void perform(async () => {
                  await mutate("", "PATCH", { goal: goalDraft });
                  setGoalDraft(undefined);
                })
              }
            >
              更新目标
            </button>
          </section>
          <section>
            <h2>文件背景卡片</h2>
            <button disabled={busy || generation.active || w.status !== "active"} onClick={() => setShowMemories(true)}>选择已保留背景</button>
            <p className="workspace-hint">
              本次会话使用的背景。可直接修改；下次理解会读取最新保存版本。
            </p>
            {(w.facts ?? []).map((f) => (
              <article className="workspace-fact" key={f.id}>
                <p>{f.text}</p>
                <small>已确认 · 仅本次</small>
                <div>
                  <button
                    disabled={busy || w.status === "ending"}
                    aria-label="修改背景"
                    onClick={() => {
                      setEditingFact(f);
                      setFactText(f.text);
                    }}
                  >
                    修改
                  </button>
                  <button
                    disabled={busy || w.status === "ending"}
                    aria-label="移除背景"
                    onClick={() => setRemoveFact(f)}
                  >
                    移除
                  </button>
                </div>
              </article>
            ))}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void perform(async () => {
                  await mutate(
                    "/facts" +
                      (editingFact
                        ? "/" + encodeURIComponent(editingFact.id)
                        : ""),
                    editingFact ? "PATCH" : "POST",
                    { text: factText.trim(), confirmed: true },
                  );
                  setFactText("");
                  setEditingFact(undefined);
                });
              }}
            >
              <label htmlFor="workspace-fact">补充本次背景</label>
              <textarea
                id="workspace-fact"
                value={factText}
                onChange={(e) => setFactText(e.target.value)}
                rows={3}
                maxLength={4000}
                placeholder="只在需要时补充，也可以跳过"
              />
              <button
                disabled={busy || w.status === "ending" || !factText.trim()}
              >
                确认属实，仅用于本次
              </button>
              {editingFact && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingFact(undefined);
                    setFactText("");
                  }}
                >
                  取消修改
                </button>
              )}
            </form>
            <button
              className="workspace-skip"
              onClick={() => composer.current?.focus()}
            >
              跳过背景，直接提问
            </button>
          </section>
        </aside>
      </div>
      {showSession && <SessionNotes workspace={w} candidates={notesCandidates} disabled={busy || generation.active || w.status !== "active"}
        close={() => setShowSession(false)} confirm={async (value, factId) => { await supplementOperation(() => mutate("/facts" + (factId ? "/" + encodeURIComponent(factId) : ""), factId ? "PATCH" : "POST", { text: value, confirmed: true }, true)); }} />}
      {showMemories && <MemoryLibrary workspace={w} close={() => setShowMemories(false)} use={memory => supplementOperation(async () => {
        const updated = await api.request<Workspace>(`/memories/${encodeURIComponent(memory.id)}/use`, { method: "POST", body: { workspace_id: w.id, expected_revision: w.revision, expected_memory_revision: memory.revision } });
        generation.invalidate(); setReadingComplete(false); setClarifications(undefined); setPreview(undefined);
        cache.setQueryData(key, updated); void cache.invalidateQueries({ queryKey: [...key, "messages"] });
      })} />}

      {source && (
        <DocumentSourceDialog workspace doc={source} close={() => setSource(undefined)} />
      )}
      {titleDraft !== undefined && (
        <Modal
          title="修改工作区标题"
          close={() => {
            if (!busy) setTitleDraft(undefined);
          }}
        >
          {error != null && <ErrorNotice error={error} />}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void perform(async () => {
                await mutate("", "PATCH", { title: titleDraft.trim() });
                setTitleDraft(undefined);
              });
            }}
          >
            <label htmlFor="workspace-title">工作区标题</label>
            <input
              id="workspace-title"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              maxLength={300}
            />
            <button disabled={busy || !titleDraft.trim()}>保存标题</button>
          </form>
        </Modal>
      )}
      {preview && (
        <ContextPreviewDialog
          preview={preview}
          allFacts={w.facts ?? []}
          allHistory={items(messages.data)}
          busy={busy}
          error={error}
          generationReady={generationReady}
          embedQueryConsent={embedQueryConsent}
          onConsentChange={setEmbedQueryConsent}
          onUpdateSelection={(selection) =>
            void perform(async () => {
              setPreview(
                await api.request<ContextPreview>(base + "/context-preview", {
                  method: "POST",
                  body: {
                    expected_revision: w.revision,
                    kind: preview.manifest.kind,
                    message: preview.manifest.message,
                    retrieval_mode: "full_text",
                    fact_ids: selection.factIds,
                    history_message_ids: selection.historyMessageIds,
                  },
                }),
              );
            })
          }
          onClose={() => setPreview(undefined)}
          onConfirm={() => void perform(async () => {
            if (Date.parse(preview.expires_at) <= Date.now()) {
              setPreview(undefined);
              throw new ApiError(409, "PREVIEW_EXPIRED", "外发预览已过期，请重新预览。");
            }
            const confirmed = preview;
            setPreview(undefined);
            await generation.start(confirmed, w.revision, embedQueryConsent);
          })}
        />
      )}
      {removeFact && (
        <Modal
          title="移除本次背景"
          close={() => {
            if (!busy) setRemoveFact(undefined);
          }}
        >
          {error != null && <ErrorNotice error={error} />}
          <p>确认移除这条背景？后续解读将不再使用它。</p>
          <blockquote>{removeFact.text}</blockquote>
          <button
            disabled={busy}
            onClick={() =>
              void perform(async () => {
                await mutate(
                  "/facts/" + encodeURIComponent(removeFact.id),
                  "DELETE",
                  {},
                );
                setRemoveFact(undefined);
              })
            }
          >
            确认移除
          </button>
        </Modal>
      )}
      {ending && (
        <Modal
          title="结束本次工作区"
          close={() => {
            if (!busy) setEnding(false);
          }}
        >
          {error != null && <ErrorNotice error={error} />}
          <p>将清除本次临时内容。先前独立保存的文件不会因此删除。</p>
          <button
            disabled={busy}
            onClick={() =>
              void perform(async () => {
                generation.invalidate();
                try {
                  await api.request(base + "/end", {
                    method: "POST",
                    body: { expected_revision: w.revision },
                  });
                } catch (failure) {
                  await workspace.refetch();
                  throw failure;
                }
                await cache.cancelQueries({ queryKey: [user.id] });
                cache.removeQueries({ queryKey: [user.id] });
                navigate("/files", { replace: true });
              })
            }
          >
            确认结束并清除临时内容
          </button>
        </Modal>
      )}
    </main>
  );
}
