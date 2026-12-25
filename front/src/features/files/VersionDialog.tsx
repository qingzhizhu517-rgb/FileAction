import { useState, type FormEvent } from "react";
import { useSession } from "../../app/session";
import { ErrorNotice, Modal } from "../../shared/ui";
import type { DocumentItem } from "../../shared/types";

export function VersionDialog({
  doc,
  close,
  done,
}: {
  doc: DocumentItem;
  close: () => void;
  done: () => void;
}) {
  const { api } = useSession();
  const [file, setFile] = useState<File>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!file) return;
    const form = new FormData();
    form.set("file", file);
    form.set("expected_revision", String(doc.revision));
    setBusy(true);
    setError(undefined);
    try {
      await api.request("/documents/" + doc.id + "/versions", {
        method: "POST",
        body: form,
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
      title="上传新版本"
      close={() => {
        if (!busy) close();
      }}
    >
      <form onSubmit={submit}>
        <label className="upload-area">
          选择新原件
          <input
            type="file"
            accept=".txt,.md,.markdown,.csv,.tsv,.json,.xml,.html,.htm,.log,.pdf,.doc,.docx,.ppt,.pptx,.pps,.ppsx,.xls,.xlsx,.xlsm"
            required
            disabled={busy}
            onChange={(e) => setFile(e.target.files?.[0])}
          />
          <small>解析失败不会替换当前可读版本。</small>
        </label>
        {error != null && <ErrorNotice error={error} />}
        <button className="primary" disabled={busy || !file}>
          {busy ? "正在解析…" : "上传新版本"}
        </button>
      </form>
    </Modal>
  );
}
