import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  Award,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileSearch,
  FileText,
  Search,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";
import { appPath } from "../../shared/basePath";
import { Modal } from "../../shared/ui";
import {
  SCHOLARSHIP_DOCUMENT,
  buildScholarshipDraft,
  evaluateScholarship,
  type PresetClause,
  type ScholarshipInput,
} from "./scholarshipPreset";
import {
  GRANT_NOTICE_DOCUMENT,
  GRANT_ROSTER_PAGES,
  buildGrantInquiryDraft,
  searchGrantRoster,
} from "./grantNoticePreset";
import "./presets.css";

function highlightText(text: string, term: string) {
  if (!term) return text;
  const idx = text.indexOf(term);
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark>{term}</mark>
      {text.slice(idx + term.length)}
    </>
  );
}

function downloadMarkdown(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function PresetsPage() {
  const [params, setParams] = useSearchParams();
  const activeFlow = params.get("flow") === "grant" ? "grant" : "scholarship";

  function selectFlow(flow: "scholarship" | "grant") {
    setParams({ flow }, { replace: true });
  }

  return (
    <main className="page presets-page">
      <header className="presets-header">
        <div>
          <div className="presets-nav-links">
            <a href={appPath("/intro/")} className="presets-back-link">
              <ArrowLeft size={14} /> 返回首页
            </a>
            <Link to="/files" className="presets-back-link">
              进入文件空间
            </Link>
          </div>
          <span className="eyebrow">PRESET WORKFLOWS · 本地预设核对（未调用外部模型）</span>
          <h1>预设文件流程体验</h1>
          <p className="presets-lead">
            已内置两份正式通知文件，无需上传即可体验“读懂与你的关系 → 回到原文核对 → 生成可编辑产物”。
          </p>
        </div>
      </header>

      <div className="preset-tabs" role="tablist" aria-label="选择预设流程">
        <button
          type="button"
          role="tab"
          aria-selected={activeFlow === "scholarship"}
          className={activeFlow === "scholarship" ? "preset-tab is-active" : "preset-tab"}
          onClick={() => selectFlow("scholarship")}
        >
          <Award size={18} />
          <div>
            <strong>流程一：国家 / 省政府奖学金评审通知解读</strong>
            <small>{SCHOLARSHIP_DOCUMENT.docNumber} · 资格对照与材料清单</small>
          </div>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeFlow === "grant"}
          className={activeFlow === "grant" ? "preset-tab is-active" : "preset-tab"}
          onClick={() => selectFlow("grant")}
        >
          <FileSearch size={18} />
          <div>
            <strong>流程二：2026年秋季国家助学金公示名单查询</strong>
            <small>{GRANT_NOTICE_DOCUMENT.docNumber} · 输入姓名即时查有没有你</small>
          </div>
        </button>
      </div>

      {activeFlow === "scholarship" ? <ScholarshipFlow /> : <GrantRosterFlow />}
    </main>
  );
}

function ScholarshipFlow() {
  const [input, setInput] = useState<ScholarshipInput>({
    name: "",
    grade: "sophomore_plus",
    academicRankPercent: "",
    comprehensiveRankPercent: "",
    hasFailedCourse: "no",
    hasOutstandingAchievement: "",
    physicalTestPassed: "",
  });
  const [sourceClause, setSourceClause] = useState<PresetClause>();
  const [draftKind, setDraftKind] = useState<"checklist" | "ppt" | "questions">("checklist");
  const [draftText, setDraftText] = useState("");
  const [draftOpen, setDraftOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const evaluation = useMemo(() => evaluateScholarship(input), [input]);

  function openDraft(kind: "checklist" | "ppt" | "questions") {
    setDraftKind(kind);
    setDraftText(buildScholarshipDraft(kind, input));
    setDraftOpen(true);
    setCopied(false);
  }

  return (
    <section className="preset-workspace" aria-label="流程一：奖学金评审通知解读">
      <div className="preset-doc-card">
        <div className="preset-doc-meta">
          <FileText size={20} />
          <div>
            <span className="preset-badge">预设文件一 · 共 {SCHOLARSHIP_DOCUMENT.pages} 页</span>
            <h2>{SCHOLARSHIP_DOCUMENT.title}</h2>
            <small>
              {SCHOLARSHIP_DOCUMENT.docNumber} · {SCHOLARSHIP_DOCUMENT.issuer} · {SCHOLARSHIP_DOCUMENT.issuedDate}印发
            </small>
          </div>
        </div>
        <div className="preset-dates-grid">
          {SCHOLARSHIP_DOCUMENT.keyDates.map((item) => (
            <div key={item.label} className="preset-date-chip">
              <span>{item.label}</span>
              <strong>{item.value}</strong>
            </div>
          ))}
        </div>
      </div>

      <div className="preset-two-col">
        <aside className="preset-panel">
          <h3>按需补充你的情况（可留空）</h3>
          <p className="preset-hint">只填与判断有关的几项，未填项会明确标为“尚待核实”，不替你猜测。</p>
          <div className="preset-form-grid">
            <label>
              姓名（可选）
              <input
                type="text"
                placeholder="例如：张同学"
                value={input.name}
                onChange={(e) => setInput((v) => ({ ...v, name: e.target.value }))}
              />
            </label>
            <label>
              当前年级
              <select
                value={input.grade}
                onChange={(e) => setInput((v) => ({ ...v, grade: e.target.value as ScholarshipInput["grade"] }))}
              >
                <option value="">暂不提供</option>
                <option value="sophomore_plus">本/专科二年级及以上</option>
                <option value="freshman">一年级（大一）</option>
              </select>
            </label>
            <label>
              学习成绩专业排名（前 %）
              <input
                type="number"
                min={1}
                max={100}
                placeholder="如 8 表示前 8%"
                value={input.academicRankPercent}
                onChange={(e) => setInput((v) => ({ ...v, academicRankPercent: e.target.value }))}
              />
            </label>
            <label>
              综合素质测评排名（前 %）
              <input
                type="number"
                min={1}
                max={100}
                placeholder="如 12 表示前 12%"
                value={input.comprehensiveRankPercent}
                onChange={(e) => setInput((v) => ({ ...v, comprehensiveRankPercent: e.target.value }))}
              />
            </label>
            <label>
              是否有不及格科目
              <select
                value={input.hasFailedCourse}
                onChange={(e) =>
                  setInput((v) => ({ ...v, hasFailedCourse: e.target.value as ScholarshipInput["hasFailedCourse"] }))
                }
              >
                <option value="">暂未核对</option>
                <option value="no">无不及格科目</option>
                <option value="yes">有不及格科目</option>
              </select>
            </label>
            <label>
              是否有学科竞赛 / 科研 / 创新等突出表现
              <select
                value={input.hasOutstandingAchievement}
                onChange={(e) =>
                  setInput((v) => ({
                    ...v,
                    hasOutstandingAchievement: e.target.value as ScholarshipInput["hasOutstandingAchievement"],
                  }))
                }
              >
                <option value="">暂不提供</option>
                <option value="yes">是（可申请放宽至前30%）</option>
                <option value="no">否</option>
              </select>
            </label>
            <label>
              国家学生体质健康标准测试是否合格
              <select
                value={input.physicalTestPassed}
                onChange={(e) =>
                  setInput((v) => ({
                    ...v,
                    physicalTestPassed: e.target.value as ScholarshipInput["physicalTestPassed"],
                  }))
                }
              >
                <option value="">暂未核对附件1</option>
                <option value="yes">合格</option>
                <option value="no">不合格</option>
              </select>
            </label>
          </div>
        </aside>

        <div className="preset-result-col">
          <section className={`preset-verdict is-${evaluation.status}`} aria-live="polite">
            <span className="preset-verdict-tag">本地预设规则解读 · 非模型生成</span>
            <h3>{evaluation.headline}</h3>
            <p>{evaluation.summary}</p>
          </section>

          <section className="preset-layers">
            <article className="preset-layer layer-doc">
              <strong className="claim-layer-badge">文件原文明确写明</strong>
              <ul>
                {evaluation.documentFacts.map((clause) => (
                  <li key={clause.id}>
                    <span>
                      <b>第 {clause.page} 页 · {clause.section}：</b>
                      {clause.quote}
                    </span>
                    <button type="button" onClick={() => setSourceClause(clause)}>
                      回到原文核对
                    </button>
                  </li>
                ))}
              </ul>
            </article>

            <article className="preset-layer layer-user">
              <strong className="claim-layer-badge">结合你已确认的背景</strong>
              {evaluation.userFacts.length > 0 ? (
                <ul>
                  {evaluation.userFacts.map((fact, idx) => (
                    <li key={idx}>{fact}</li>
                  ))}
                </ul>
              ) : (
                <p>你暂未提供个人背景，当前仅依据文件原文展示关键门槛。</p>
              )}
            </article>

            <article className="preset-layer layer-unknown">
              <strong className="claim-layer-badge">尚待核实 / 暂不确定</strong>
              <ul>
                {evaluation.unknowns.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </article>
          </section>

          <section className="preset-action-box">
            <h3>理解之后，生成可编辑产物</h3>
            <p>{SCHOLARSHIP_DOCUMENT.submissionInfo}</p>
            <div className="preset-action-buttons">
              <button type="button" className="primary" onClick={() => openDraft("checklist")}>
                生成材料准备清单
              </button>
              <button type="button" onClick={() => openDraft("ppt")}>
                生成 5 分钟答辩 PPT 提纲
              </button>
              <button type="button" onClick={() => openDraft("questions")}>
                生成待核实问题清单
              </button>
            </div>
            {draftOpen && (
              <div className="preset-draft-editor">
                <div className="preset-draft-toolbar">
                  <strong>
                    可编辑产物：
                    {draftKind === "checklist"
                      ? "材料准备清单"
                      : draftKind === "ppt"
                        ? "5分钟公开答辩PPT提纲"
                        : "待核实问题清单"}
                  </strong>
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(draftText);
                        setCopied(true);
                      }}
                    >
                      <ClipboardCopy size={14} /> {copied ? "已复制" : "复制全文"}
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadMarkdown(`奖学金_${draftKind}.md`, draftText)}
                    >
                      <Download size={14} /> 下载 Markdown
                    </button>
                  </div>
                </div>
                <textarea
                  aria-label="可编辑产物内容"
                  rows={12}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                />
              </div>
            )}
          </section>
        </div>
      </div>

      {sourceClause && (
        <Modal title={`回到原文核对 · 第 ${sourceClause.page} 页`} close={() => setSourceClause(undefined)}>
          <div className="preset-source-modal">
            <span className="evidence-highlight-badge">已高亮对应原文</span>
            <h4>
              {SCHOLARSHIP_DOCUMENT.docNumber} · {sourceClause.section}
            </h4>
            <p>{highlightText(sourceClause.fullText, sourceClause.quote)}</p>
          </div>
        </Modal>
      )}
    </section>
  );
}

function GrantRosterFlow() {
  const [nameInput, setNameInput] = useState("");
  const [submittedName, setSubmittedName] = useState("");
  const [inspectPage, setInspectPage] = useState<number>();
  const [inquiryDraft, setInquiryDraft] = useState("");
  const [copied, setCopied] = useState(false);

  const searchResult = useMemo(() => searchGrantRoster(submittedName), [submittedName]);
  const pageData = useMemo(
    () => GRANT_ROSTER_PAGES.find((p) => p.page === inspectPage),
    [inspectPage],
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    setSubmittedName(cleaned);
    setInquiryDraft("");
    setCopied(false);
  }

  return (
    <section className="preset-workspace" aria-label="流程二：国家助学金公示名单查询">
      <div className="preset-doc-card">
        <div className="preset-doc-meta">
          <FileSearch size={20} />
          <div>
            <span className="preset-badge">预设文件二 · 公示正文 + 第 3–33 页完整名单</span>
            <h2>{GRANT_NOTICE_DOCUMENT.title}</h2>
            <small>
              {GRANT_NOTICE_DOCUMENT.docNumber} · {GRANT_NOTICE_DOCUMENT.issuer} · {GRANT_NOTICE_DOCUMENT.issuedDate}印发
            </small>
          </div>
        </div>
        <div className="preset-dates-grid">
          <div className="preset-date-chip">
            <span>公示时间</span>
            <strong>{GRANT_NOTICE_DOCUMENT.publicityPeriod}</strong>
          </div>
          <div className="preset-date-chip">
            <span>公示人数（原文说明）</span>
            <strong>吕文博等 {GRANT_NOTICE_DOCUMENT.totalMentioned} 名同学</strong>
          </div>
          <div className="preset-date-chip">
            <span>异议受理电话</span>
            <strong>{GRANT_NOTICE_DOCUMENT.objectionPhone}</strong>
          </div>
          <div className="preset-date-chip">
            <span>异议受理邮箱</span>
            <strong>{GRANT_NOTICE_DOCUMENT.objectionEmail}</strong>
          </div>
        </div>
      </div>

      <form className="grant-search-box" onSubmit={handleSubmit}>
        <label htmlFor="grant-name-input">
          <strong>告诉我你的姓名，我帮你核对这份公示名单里有没有你</strong>
        </label>
        <div className="grant-search-row">
          <input
            id="grant-name-input"
            type="text"
            placeholder="请输入你的姓名，例如：吕文博、张雪、王笑…"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            maxLength={30}
          />
          <button type="submit" className="primary" disabled={!nameInput.trim()}>
            <Search size={16} /> 立即核对名单
          </button>
        </div>
        <p className="preset-hint">
          示例姓名快捷测试：
          {["吕文博", "张雪", "凯丽比努尔·买买提", "张三"].map((sample) => (
            <button
              key={sample}
              type="button"
              className="sample-chip"
              onClick={() => {
                setNameInput(sample);
                setSubmittedName(sample);
                setInquiryDraft("");
                setCopied(false);
              }}
            >
              {sample}
            </button>
          ))}
        </p>
      </form>

      {submittedName && (
        <div className="grant-result-area" aria-live="polite">
          {searchResult.found ? (
            <section className="preset-verdict is-eligible">
              <div className="verdict-title-row">
                <CheckCircle2 size={22} />
                <h3>
                  名单中有你！「{searchResult.query}」在 2026 年秋季国家助学金公示名单中
                  {searchResult.exactMatches.length > 1
                    ? `（共查到 ${searchResult.exactMatches.length} 处同名记录）`
                    : ""}
                </h3>
              </div>
              <p>
                已在预设文件《{GRANT_NOTICE_DOCUMENT.title}》（{GRANT_NOTICE_DOCUMENT.docNumber}）附件名单中精确匹配到姓名“
                {searchResult.query}”。公示期为 {GRANT_NOTICE_DOCUMENT.publicityPeriod}。
                {searchResult.exactMatches.length > 1 &&
                  "由于公示名单仅列姓名未附学院学号，若存在重名，请结合本学院初审公示进一步确认。"}
              </p>
              <ul className="grant-match-list">
                {searchResult.exactMatches.map((m, idx) => (
                  <li key={`${m.page}-${m.lineIndex}-${idx}`}>
                    <div>
                      <span className="evidence-highlight-badge">
                        第 {m.page} 页 · 第 {m.lineIndex} 行
                      </span>
                      <p>{highlightText(m.lineText, m.matchedName)}</p>
                    </div>
                    <button type="button" onClick={() => setInspectPage(m.page)}>
                      回到第 {m.page} 页原文核对
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <section className="preset-verdict is-ineligible">
              <div className="verdict-title-row">
                <AlertCircle size={22} />
                <h3>名单中没有查到「{searchResult.query}」</h3>
              </div>
              <p>
                已精确比对《{GRANT_NOTICE_DOCUMENT.title}》（{GRANT_NOTICE_DOCUMENT.docNumber}）第 3–33 页全部已收录公示名单，未找到姓名“
                {searchResult.query}”。请先检查姓名输入是否有错别字或生僻字；如有异议，请于{" "}
                <strong>{GRANT_NOTICE_DOCUMENT.objectionDeadline}</strong> 实名向纪检监察办公室反映（电话：
                {GRANT_NOTICE_DOCUMENT.objectionPhone}，邮箱：{GRANT_NOTICE_DOCUMENT.objectionEmail}）。
              </p>
              {searchResult.similarMatches.length > 0 && (
                <div className="grant-similar-box">
                  <strong>相近姓名提示（供核对是否存在误输）：</strong>
                  <ul>
                    {searchResult.similarMatches.map((m, idx) => (
                      <li key={`${m.page}-${m.lineIndex}-${idx}`}>
                        <span>
                          {m.matchedName}（第 {m.page} 页第 {m.lineIndex} 行）
                        </span>
                        <button type="button" onClick={() => setInspectPage(m.page)}>
                          查看该页原文
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="preset-action-buttons">
                <button
                  type="button"
                  className="primary"
                  onClick={() => {
                    setInquiryDraft(buildGrantInquiryDraft(searchResult.query));
                    setCopied(false);
                  }}
                >
                  生成实名异议 / 核实说明草稿
                </button>
              </div>
              {inquiryDraft && (
                <div className="preset-draft-editor">
                  <div className="preset-draft-toolbar">
                    <strong>可编辑产物：公示结果实名核实说明草稿</strong>
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(inquiryDraft);
                          setCopied(true);
                        }}
                      >
                        <ClipboardCopy size={14} /> {copied ? "已复制" : "复制全文"}
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadMarkdown(`助学金公示核实_${searchResult.query}.md`, inquiryDraft)}
                      >
                        <Download size={14} /> 下载 Markdown
                      </button>
                    </div>
                  </div>
                  <textarea
                    aria-label="公示核实说明草稿"
                    rows={10}
                    value={inquiryDraft}
                    onChange={(e) => setInquiryDraft(e.target.value)}
                  />
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {pageData && (
        <Modal title={`原文核对 · 第 ${pageData.page} 页公示名单`} close={() => setInspectPage(undefined)}>
          <div className="preset-source-modal">
            <span className="evidence-highlight-badge">
              {GRANT_NOTICE_DOCUMENT.docNumber} · 第 {pageData.page} 页
            </span>
            <div className="roster-page-lines">
              {pageData.lines.map((line, i) => (
                <p key={i}>
                  <small>{i + 1}.</small> {highlightText(line, searchResult.query)}
                </p>
              ))}
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}
