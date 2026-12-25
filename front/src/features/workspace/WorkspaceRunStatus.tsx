import { ErrorNotice } from "../../shared/ui";
import {
  phaseLabels,
  terminalLabels,
  type useWorkspaceRun,
} from "./useWorkspaceRun";

type Generation = ReturnType<typeof useWorkspaceRun>;

export function WorkspaceRunStatus({ generation }: { generation: Generation }) {
  return (
    <>
      {(generation.run ||
        generation.submitting ||
        generation.error != null) && (
        <section className="workspace-run" aria-label="本次生成状态">
          <strong role="status">
            {generation.submitting
              ? "正在提交已确认请求…"
              : generation.run
                ? (terminalLabels[generation.run.status] ??
                  phaseLabels[generation.run.phase] ??
                  generation.run.phase)
                : "本次请求未完成"}
          </strong>
          {generation.run?.error_code && (
            <p>错误代码：{generation.run.error_code}</p>
          )}
          {generation.error != null && (
            <ErrorNotice
              error={generation.error}
              retry={generation.canRetryRead ? generation.retryRead : undefined}
            />
          )}
          {generation.run && generation.active && (
            <button
              disabled={generation.cancelling}
              onClick={() => void generation.cancel()}
            >
              取消本次生成
            </button>
          )}
          {generation.run?.status === "queued" && (
            <p className="run-hint">
              请求已进入等待队列。若长时间停留在此状态，通常表示本机尚未启动生成处理进程，或模型服务不可用；可以先取消，待服务就绪后重新预览。
            </p>
          )}
          {!generation.active && !generation.result && (
            <p>你的问题已保留。再次生成请重新预览并确认外发范围。</p>
          )}
        </section>
      )}
    </>
  );
}
