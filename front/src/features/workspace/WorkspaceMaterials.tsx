import { FileText, ShieldCheck } from "lucide-react";
import type { DocumentItem } from "../../shared/types";

export function WorkspaceMaterials({
  documents,
  onOpen,
}: {
  documents: DocumentItem[] | undefined;
  onOpen: (document: DocumentItem) => void;
}) {
  return (
    <aside className="workspace-materials">
      <h2>
        <FileText size={17} /> 本次材料
      </h2>
      <p className="workspace-hint">原文是判断依据；读取不等于外发。</p>
      {documents?.length ? (
        documents.map((doc) => (
          <button
            key={doc.id}
            className="workspace-file"
            onClick={() => onOpen(doc)}
            aria-label={"阅读 " + doc.name}
          >
            <FileText size={20} />
            <span>
              {doc.name}
              <small>
                {doc.parse_status === "ready"
                  ? "原文已就绪"
                  : "解析状态：" + doc.parse_status}
              </small>
            </span>
          </button>
        ))
      ) : (
        <p>尚未选择材料。</p>
      )}
      <div className="workspace-privacy">
        <ShieldCheck size={20} />
        <strong>本次内容，默认临时</strong>
        <p>
          确认事实仅用于本次，不代表同意长期保存。发送模型前会展示具体范围。
        </p>
      </div>
    </aside>
  );
}
