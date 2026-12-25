import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router";
import { AnswerResult } from "./AnswerResult";
import { ContextPreviewDialog } from "./ContextPreviewDialog";
import type { ContextPreview } from "../../shared/types";
import type { AnswerEnvelope } from "./useWorkspaceRun";

afterEach(() => {
  cleanup();
});

describe("宣传片对齐：发送范围可见可控", () => {
  it("允许在发送范围确认弹窗中勾选/取消个人背景并触发重新预览", () => {
    const onUpdateSelection = vi.fn();
    const preview: ContextPreview = {
      preview_id: "p-1",
      manifest_hash: "h-1",
      expires_at: new Date(Date.now() + 120000).toISOString(),
      manifest: {
        kind: "interpret",
        retrieval_mode: "full_text",
        model: { domain: "example.test", name: "synthetic-model" },
        goal: "核对奖学金加分条件",
        message: "这份通知对我意味着什么？",
        documents: [
          {
            document_id: "d-1",
            document_version_id: "v-1",
            name: "2026年度奖学金评定通知.pdf",
            segments: [{ segment_id: "s-1", location: "第四条", text: "科研项目成果可申请加分。" }],
          },
        ],
        facts: [{ id: "f-1", version: 1, text: "大三计算机专业，6月结题科研项目负责人", confirmed: true as const, retention: "temporary" }],
        history: [{ id: "m-1", role: "user", text: "此前提问记录" }],
        coverage: "full_selected_text",
        character_counts: { documents: 12, facts: 20 },
        estimated_tokens: 120,
      },
    };
    const allFacts = [
      { id: "f-1", version: 1, text: "大三计算机专业，6月结题科研项目负责人", confirmed: true as const, retention: "temporary" as const },
      { id: "f-2", version: 1, text: "未勾选的私有备注：本周在外地", confirmed: true as const, retention: "temporary" as const },
    ];

    render(
      <MemoryRouter>
        <ContextPreviewDialog
          preview={preview}
          allFacts={allFacts}
          allHistory={[{ id: "m-1", role: "user", text: "此前提问记录" }]}
          busy={false}
          error={undefined}
          generationReady
          embedQueryConsent={false}
          onConsentChange={vi.fn()}
          onUpdateSelection={onUpdateSelection}
          onClose={vi.fn()}
          onConfirm={vi.fn()}
        />
      </MemoryRouter>,
    );

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("外发前可见可控")).toBeInTheDocument();
    const includedFact = within(dialog).getByLabelText(/大三计算机专业/) as HTMLInputElement;
    const excludedFact = within(dialog).getByLabelText(/未勾选的私有备注/) as HTMLInputElement;
    expect(includedFact.checked).toBe(true);
    expect(excludedFact.checked).toBe(false);

    fireEvent.click(includedFact);
    expect(onUpdateSelection).toHaveBeenCalledWith({
      factIds: [],
      historyMessageIds: ["m-1"],
    });
  });
});

describe("宣传片对齐：三层依据区分与回到原文高亮核对", () => {
  it("清晰展示三层依据并在核对来源时高亮对应原文引句", () => {
    const answer: AnswerEnvelope = {
      summary: "你的科研项目可能满足第四条加分条件，但需核对是否重复申报。",
      coverage: "full_selected_text",
      questions: [],
      unknowns: ["该科研项目是否已在往年评定中使用过，尚待核实。"],
      memory_candidates: [],
      action_candidates: [],
      artifact: null,
      claims: [
        {
          id: "c1",
          kind: "document_fact",
          text: "第四条写明科研项目成果可申请加分，须在本学年内结题。",
          evidence: [
            {
              type: "document",
              document_id: "d-1",
              version: "v-1",
              segment_id: "s-1",
              location: "第四条",
              quote: "科研项目成果可申请加分",
            },
          ],
        },
        {
          id: "c2",
          kind: "user_fact",
          text: "你已确认智能校园项目于6月结题且担任负责人。",
          evidence: [{ type: "fact", fact_id: "f-1", version: 1 }],
        },
      ],
    };

    const snapshot = {
      manifest: {
        kind: "interpret",
        retrieval_mode: "full_text",
        model: { domain: "example.test", name: "synthetic-model" },
        goal: "",
        message: "",
        documents: [
          {
            document_id: "d-1",
            document_version_id: "v-1",
            name: "2026年度奖学金评定通知.pdf",
            segments: [
              {
                segment_id: "s-1",
                location: "第四条",
                text: "四、科研项目成果可申请加分，且成果须在本学年内完成结题。",
              },
            ],
          },
        ],
        facts: [{ id: "f-1", version: 1, text: "智能校园项目于6月结题，担任负责人", confirmed: true as const, retention: "temporary" as const }],
        history: [],
        coverage: "full_selected_text",
        character_counts: {},
        estimated_tokens: 100,
      },
    };

    render(<AnswerResult answer={answer} snapshot={snapshot} />);

    expect(screen.getByText("文件原文明确写明")).toBeInTheDocument();
    expect(screen.getByText("结合你已确认的背景")).toBeInTheDocument();
    expect(screen.getByText("尚待核实 / 暂不确定")).toBeInTheDocument();
    expect(screen.getByText("该科研项目是否已在往年评定中使用过，尚待核实。")).toBeInTheDocument();
    expect(screen.getByText(/不把推断包装成事实/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "查看来源 c1-1" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("已高亮对应原文")).toBeInTheDocument();
    const highlighted = dialog.querySelector("mark");
    expect(highlighted).not.toBeNull();
    expect(highlighted?.textContent).toBe("科研项目成果可申请加分");
  });
});
