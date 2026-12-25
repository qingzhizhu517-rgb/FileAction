import { useState, type FormEvent } from "react";
import { useSession } from "../../app/session";
import { ErrorNotice, Modal } from "../../shared/ui";
import type { DocumentItem } from "../../shared/types";

export function MetadataDialog({
  doc,
  close,
  done,
}: {
  doc: DocumentItem;
  close: () => void;
  done: () => void;
}) {
  const { api } = useSession();
  const [name, setName] = useState(doc.name);
  const [category, setCategory] = useState(doc.category ?? "uncategorized");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await api.request("/documents/" + doc.id, {
        method: "PATCH",
        body: { name: name.trim(), category, expected_revision: doc.revision },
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
      title="编辑文件信息"
      close={() => {
        if (!busy) close();
      }}
    >
      <form onSubmit={save}>
        <label>
          展示名
          <input
            value={name}
            maxLength={512}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <label>
          文件分类
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="uncategorized">未分类</option>
            <option value="notice">机会与通知</option>
            <option value="material">我的材料</option>
          </select>
        </label>
        {error != null && <ErrorNotice error={error} />}
        <button className="primary" disabled={busy || !name.trim()}>
          {busy ? "正在保存…" : "保存信息"}
        </button>
      </form>
    </Modal>
  );
}
