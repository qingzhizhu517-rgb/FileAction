import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "../../app/session";
import { ApiError } from "../../shared/api";
import { ErrorNotice, Modal } from "../../shared/ui";
import type { Configuration, DocumentItem } from "../../shared/types";

export function UploadDialog({
  initialFile,
  close,
  done,
}: {
  initialFile?: File;
  close: () => void;
  done: (doc: DocumentItem) => void;
}) {
  const { user, api } = useSession();
  const [selectedFile, setSelectedFile] = useState<File | undefined>(
    initialFile,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const config = useQuery({
    queryKey: [user.id, "config"],
    queryFn: ({ signal }) => api.request<Configuration>("/config", { signal }),
  });
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData();
    const file = selectedFile;
    if (!file?.size || file.size > 10 * 1024 * 1024) {
      setError(
        new ApiError(413, "FILE_TOO_LARGE", "请选择非空且不超过10 MiB的文件。"),
      );
      return;
    }
    if (!config.data?.cos?.configured || !config.data.storage_notice_version) {
      setError(
        new ApiError(
          503,
          "STORAGE_UNAVAILABLE",
          "文件空间暂不可用，请稍后重试。",
        ),
      );
      return;
    }
    form.set("file", file);
    form.set("retention", "retained");
    form.set("consent_to_store", "true");
    form.set(
      "storage_notice_version",
      config.data?.storage_notice_version ?? "",
    );
    setBusy(true);
    setError(undefined);
    try {
      done(
        await api.request<DocumentItem>("/documents", {
          method: "POST",
          body: form,
        }),
      );
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title="上传文件"
      close={() => {
        if (!busy) close();
      }}
    >
      <form onSubmit={submit}>
        <label className="upload-area">
          选择文件
          <input
            aria-label="选择文件"
            name="file"
            type="file"
            onChange={(e) => {
              setSelectedFile(e.target.files?.[0]);
            }}
            accept=".txt,.md,.markdown,.csv,.tsv,.json,.xml,.html,.htm,.log,.pdf,.doc,.docx,.ppt,.pptx,.pps,.ppsx,.xls,.xlsx,.xlsm"
            required={!selectedFile}
            disabled={busy}
          />
          <small>支持文档、演示文稿、表格及文本 PDF · 最大10 MiB</small>
        </label>
        {selectedFile && (
          <div role="status">
            <p>已选择：{selectedFile.name}</p>
            <p className="hint">点击“开始上传”，保存到文件空间并开始阅读。</p>
          </div>
        )}
        <div className="consent-box">
          <p>
            点击“开始上传”即同意将原件保存到你的文件空间，方便以后继续阅读；可在文件管理中删除。
          </p>
          <small>发送给模型前会另外展示本次使用范围。</small>
          {config.isPending && <p role="status">正在连接文件空间…</p>}
          {config.error && (
            <ErrorNotice
              error={config.error}
              retry={() => void config.refetch()}
            />
          )}
          {config.isSuccess && !config.data?.cos?.configured && (
            <p role="alert">文件空间暂不可用，请稍后重试。</p>
          )}
        </div>
        {error != null && <ErrorNotice error={error} />}
        <button
          className="primary"
          disabled={
            busy ||
            !selectedFile ||
            !config.data?.cos?.configured ||
            !config.data.storage_notice_version
          }
        >
          {busy ? "正在上传…" : "开始上传"}
        </button>
      </form>
    </Modal>
  );
}
