import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router";
import { PresetsPage } from "./PresetsPage";

afterEach(() => {
  cleanup();
});

describe("预设流程一：国家/省政府奖学金评审通知解读", () => {
  it("根据填写的排名给出对应结论、支持回到原文高亮核对并生成可编辑清单", () => {
    render(
      <MemoryRouter initialEntries={["/presets?flow=scholarship"]}>
        <PresetsPage />
      </MemoryRouter>,
    );

    expect(screen.getByText(/关于做好 2025-2026 学年国家奖学金和省政府奖学金评审工作的通知/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/学习成绩专业排名/), { target: { value: "8" } });
    fireEvent.change(screen.getByLabelText(/综合素质测评排名/), { target: { value: "9" } });
    expect(screen.getByText(/同时满足国家奖学金（10000元）与省政府奖学金（6000元）成绩门槛/)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "回到原文核对" })[0]);
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("已高亮对应原文")).toBeInTheDocument();
    expect(dialog.querySelector("mark")).not.toBeNull();
    fireEvent.click(within(dialog).getByRole("button", { name: "关闭" }));

    fireEvent.click(screen.getByRole("button", { name: "生成材料准备清单" }));
    const editor = screen.getByLabelText("可编辑产物内容") as HTMLTextAreaElement;
    expect(editor.value).toContain("2026年9月17日");
    expect(editor.value).toContain("wfitxsc@wfit.edu.cn");
  });
});

describe("预设流程二：2026年秋季国家助学金获得者名单公示查询", () => {
  it("输入名单中存在的姓名时告知有你并定位页码，不存在时告知没有你并可生成核实草稿", () => {
    render(
      <MemoryRouter initialEntries={["/presets?flow=grant"]}>
        <PresetsPage />
      </MemoryRouter>,
    );

    const input = screen.getByLabelText(/告诉我你的姓名/);
    fireEvent.change(input, { target: { value: "吕文博" } });
    fireEvent.click(screen.getByRole("button", { name: /立即核对名单/ }));

    expect(screen.getByText(/名单中有你！「吕文博」/)).toBeInTheDocument();
    expect(screen.getByText(/第 3 页 · 第 1 行/)).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "合成未入榜同学" } });
    fireEvent.click(screen.getByRole("button", { name: /立即核对名单/ }));

    expect(screen.getByText(/名单中没有查到「合成未入榜同学」/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /生成实名异议/ }));
    const draft = screen.getByLabelText("公示核实说明草稿") as HTMLTextAreaElement;
    expect(draft.value).toContain("合成未入榜同学");
    expect(draft.value).toContain("0536-3091193");
  });
});
