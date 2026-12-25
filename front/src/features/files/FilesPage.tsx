import { useState, type DragEvent } from "react";
import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Link, useNavigate } from "react-router";
import {
  FileText,
  Upload,
  ArrowRight,
  Search,
  LayoutGrid,
  List,
  ArrowUpRight,
} from "lucide-react";
import { useSession } from "../../app/session";
import { items } from "../../shared/api";
import { appPath } from "../../shared/basePath";
import { Empty, ErrorNotice } from "../../shared/ui";
import type {
  DocumentItem,
  Workspace,
} from "../../shared/types";
import { MetadataDialog } from "./MetadataDialog";
import { VersionDialog } from "./VersionDialog";
import { DeleteDocumentDialog } from "./DeleteDocumentDialog";
import { UploadDialog } from "./UploadDialog";
import { DocumentSourceDialog } from "./DocumentSourceDialog";
import { IndexDialog } from "./IndexDialog";
import { useDocuments } from "./useDocuments";
const statuses: Record<string, string> = {
  ready: "已就绪",
  pending: "等待处理",
  queued: "排队中",
  processing: "处理中",
  failed: "失败",
  not_indexed: "未建立",
  not_requested: "未建立",
  cancelled: "已取消",
  stale: "需更新",
};
export function FilesPage() {
  const { user, api } = useSession();
  const cache = useQueryClient();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [list, setList] = useState(true);
  const [upload, setUpload] = useState(false);
  const [droppedFile, setDroppedFile] = useState<File>();
  const [dragging, setDragging] = useState(false);
  const [source, setSource] = useState<DocumentItem>();
  const [uploaded, setUploaded] = useState<DocumentItem>();
  const [indexDoc, setIndexDoc] = useState<DocumentItem>();
  const [editDoc, setEditDoc] = useState<DocumentItem>();
  const [versionDoc, setVersionDoc] = useState<DocumentItem>();
  const [deleteDoc, setDeleteDoc] = useState<DocumentItem>();
  const [error, setError] = useState<unknown>();
  const [opening, setOpening] = useState(false);
  const files = useDocuments(api, user.id, search, category);
  const temporary = useQuery({
    queryKey: [user.id, "temporary-workspaces"],
    queryFn: ({ signal }) =>
      api.request<Workspace[] | { items: Workspace[] }>(
        "/workspaces/temporary",
        { signal },
      ),
  });
  const visible = files.data?.pages.flatMap((page) => page.items) ?? [];
  async function openWorkspace(doc: DocumentItem) {
    setOpening(true);
    setError(undefined);
    try {
      const w = await api.request<Workspace>("/workspaces", {
        method: "POST",
        body: { primary_document_id: doc.id, retention: "temporary" },
      });
      void cache.invalidateQueries({
        queryKey: [user.id, "temporary-workspaces"],
      });
      navigate("/workspaces/" + w.id);
    } catch (e) {
      setError(e);
    } finally {
      setOpening(false);
    }
  }
  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (!file) return;
    setDroppedFile(file);
    setUpload(true);
  }
  return (
    <main className="page files-entry">
      <div className="page-heading files-heading">
        <div>
          <h1>文件空间</h1>
        </div>
        <a className="files-how" href={appPath("/intro/")}>
          看看文启如何理解 <ArrowUpRight size={15} />
        </a>
      </div>
      <section
        className={"files-upload-hero" + (dragging ? " is-dragging" : "")}
        aria-label="上传一份文件"
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false); }}
        onDrop={handleDrop}
      >
        <div className="files-upload-copy">
          <span className="files-upload-symbol" aria-hidden="true"><Upload size={22} /></span>
          <div>
            <h2>上传一份文件</h2>
            <p>拖入文件，支持演示文稿、文档、表格、Markdown 和文本 PDF · 最大 10 MiB</p>
          </div>
        </div>
        <button className="primary" onClick={() => { setDroppedFile(undefined); setUpload(true); }}>
          上传并理解 <ArrowRight size={17} />
        </button>
      </section>
      <section className="preset-entry-bar" aria-label="预设体验流程">
        <span>
          <strong>预设流程</strong>：无需上传，直接体验两份内置通知文件
        </span>
        <div>
          <Link to="/presets?flow=scholarship">
            流程一：奖学金评审通知解读 <ArrowRight size={14} />
          </Link>
          <Link to="/presets?flow=grant">
            流程二：国家助学金公示名单查询 <ArrowRight size={14} />
          </Link>
        </div>
      </section>
      {uploaded && (
        <section
          className="temporary-bar upload-success"
          role="status"
          aria-live="polite"
        >
          <strong>上传成功：{uploaded.name}</strong>
          <span>
            {opening
              ? "正在打开阅读工作区…"
              : "文件已接收，可以继续进入工作区。"}
          </span>
          <button onClick={() => setSource(uploaded)}>预览原文</button>
          <button
            disabled={opening}
            onClick={() => void openWorkspace(uploaded)}
          >
            进入工作区
          </button>
        </section>
      )}
      {temporary.error && (
        <ErrorNotice
          error={temporary.error}
          retry={() => void temporary.refetch()}
        />
      )}{" "}
      {items(temporary.data).length > 0 && (
        <section className="temporary-bar recent-workspaces" aria-label="最近继续">
          <strong>最近继续</strong>
          {items(temporary.data).map((w) => (
            <Link key={w.id} to={"/workspaces/" + encodeURIComponent(w.id)}>
              {w.title || "未命名工作区"} <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ))}
        </section>
      )}
      <div className="files-library-heading">
        <h2>我的文件</h2>
      </div>
      <div className="file-toolbar">
        <div className="tabs">
          {[
            ["", "全部文件"],
            ["notice", "机会与通知"],
            ["material", "我的材料"],
          ].map(([key, label]) => (
            <button
              key={key}
              className={category === key ? "active" : ""}
              onClick={() => setCategory(key)}
            >
              {label}
              {!key && (
                <small>{files.data?.pages[0]?.total ?? visible.length}</small>
              )}
            </button>
          ))}
        </div>
        <div className="search-tools">
          <label className="search">
            <Search size={16} />
            <input
              aria-label="搜索文件"
              placeholder="搜索文件…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <button
            aria-label="网格视图"
            aria-pressed={!list}
            className="icon-button"
            onClick={() => setList(false)}
          >
            <LayoutGrid size={16} />
          </button>
          <button
            aria-label="列表视图"
            aria-pressed={list}
            className="icon-button"
            onClick={() => setList(true)}
          >
            <List size={16} />
          </button>
        </div>
      </div>
      {files.isPending ? (
        <p role="status">正在加载文件…</p>
      ) : files.error ? (
        <ErrorNotice error={files.error} retry={() => void files.refetch()} />
      ) : visible.length === 0 ? (
        <Empty
          title={search || category ? "没有符合条件的文件" : "还没有保存的文件"}
        >
          上传一份文件，保存后会出现在这里。
        </Empty>
      ) : (
        <div className={list ? "file-grid list-view" : "file-grid"}>
          {visible.map((doc) => (
            <article className="file-card" key={doc.id}>
              <div className="file-title">
                <span className="file-icon">
                  <FileText size={24} />
                </span>
                <h2>{doc.name}</h2>
              </div>
              <small>
                {doc.deletion_state === "deleting"
                  ? "删除处理中"
                  : doc.retention === "retained"
                    ? "已保存到文件空间"
                    : "仅本次使用"}
                {doc.size_bytes
                  ? " · " + Math.ceil(doc.size_bytes / 1024) + " KB"
                  : ""}
              </small>
              <div className="file-status">
                <span>
                  解析：{statuses[doc.parse_status] ?? doc.parse_status}
                </span>
              </div>
              <footer className="file-reading-actions">
                <button
                  className="file-read-button"
                  disabled={opening || doc.deletion_state === "deleting"}
                  onClick={() => void openWorkspace(doc)}
                >
                  读懂这份文件 <ArrowUpRight size={14} />
                </button>
                <button onClick={() => setSource(doc)}>预览原文</button>
              </footer>
              <details className="file-management">
                <summary>文件管理</summary>
                <p className="hint">
                  语义索引：{statuses[doc.index_status] ?? doc.index_status}
                </p>
                <div>
                  <button onClick={() => setEditDoc(doc)}>编辑信息</button>
                  <button onClick={() => setVersionDoc(doc)}>上传新版本</button>
                  <button onClick={() => setIndexDoc(doc)}>管理语义索引</button>
                  <button
                    disabled={doc.deletion_state === "deleting"}
                    onClick={() => setDeleteDoc(doc)}
                  >
                    删除文件
                  </button>
                </div>
              </details>
            </article>
          ))}
        </div>
      )}
      {error != null && <ErrorNotice error={error} />}
      <footer className="page-footer">
        文件与个人背景，只为属于你的下一步服务。
        <span>
          {files.data?.pages[0]?.total ?? visible.length} 份已保存文件
        </span>
        {files.hasNextPage && (
          <button
            disabled={files.isFetchingNextPage}
            onClick={() => void files.fetchNextPage()}
          >
            {files.isFetchingNextPage ? "正在加载…" : "加载更多"}
          </button>
        )}
      </footer>
      {upload && (
        <UploadDialog
          initialFile={droppedFile}
          close={() => { setUpload(false); setDroppedFile(undefined); }}
          done={(doc) => {
            setUpload(false);
            setDroppedFile(undefined);
            void cache.invalidateQueries({ queryKey: [user.id, "documents"] });
            setUploaded(doc);
            void openWorkspace(doc);
          }}
        />
      )}{" "}
      {source && (
        <DocumentSourceDialog doc={source} close={() => setSource(undefined)} />
      )}
      {editDoc && (
        <MetadataDialog
          doc={editDoc}
          close={() => setEditDoc(undefined)}
          done={() => {
            setEditDoc(undefined);
            void cache.invalidateQueries({ queryKey: [user.id, "documents"] });
          }}
        />
      )}
      {versionDoc && (
        <VersionDialog
          doc={versionDoc}
          close={() => setVersionDoc(undefined)}
          done={() => {
            setVersionDoc(undefined);
            void cache.invalidateQueries({ queryKey: [user.id, "documents"] });
          }}
        />
      )}
      {deleteDoc && (
        <DeleteDocumentDialog
          doc={deleteDoc}
          close={() => setDeleteDoc(undefined)}
          done={() => {
            setDeleteDoc(undefined);
            void cache.invalidateQueries({ queryKey: [user.id, "documents"] });
          }}
        />
      )}
      {indexDoc && (
        <IndexDialog
          doc={indexDoc}
          api={api}
          userId={user.id}
          close={() => setIndexDoc(undefined)}
        />
      )}
    </main>
  );
}
