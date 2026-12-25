export type ScholarshipInput = {
  name: string;
  grade: "" | "freshman" | "sophomore_plus";
  academicRankPercent: string;
  comprehensiveRankPercent: string;
  hasFailedCourse: "" | "no" | "yes";
  hasOutstandingAchievement: "" | "yes" | "no";
  physicalTestPassed: "" | "yes" | "no";
};

export type PresetClause = {
  id: string;
  page: number;
  section: string;
  quote: string;
  fullText: string;
};

export type ScholarshipEvaluation = {
  headline: string;
  status: "eligible" | "conditional" | "ineligible" | "needs_info";
  summary: string;
  documentFacts: PresetClause[];
  userFacts: string[];
  unknowns: string[];
};

export const SCHOLARSHIP_DOCUMENT = {
  docNumber: "潍理工学字〔2026〕59 号",
  title: "关于做好 2025-2026 学年国家奖学金和省政府奖学金评审工作的通知",
  issuer: "潍坊理工学院学生工作处（部） / 共青团潍坊理工学院委员会",
  issuedDate: "2026 年 9 月 14 日",
  pages: 5,
  keyDates: [
    { label: "学生申请时间（审批表统一填写）", value: "2026 年 9 月 17 日" },
    { label: "推荐人意见时间（辅导员或班主任）", value: "2026 年 9 月 18 日" },
    { label: "院系意见时间（审批表统一填写）", value: "2026 年 9 月 24 日" },
    { label: "材料报送截止时间", value: "2026 年 9 月 24 日上午 10 点" },
  ],
  submissionInfo:
    "附件 3、4 由学院存档；附件 5、6 纸质版各一式一份交至主校区（青州）行政楼 111 或中心校区（潍坊）思远大厦 N505 室；电子版发至学生处邮箱 wfitxsc@wfit.edu.cn。",
  attachments: [
    "1. 潍坊理工学院2025年国家学生体质健康标准测试成绩",
    "2. 2025-2026学年国家、省政府奖学金推荐名额",
    "3. 2025-2026学年国家奖学金申请审批表",
    "4. 2025-2026学年山东省政府奖学金申请审批表",
    "5. 2025-2026学年国家奖学金、省政府奖学金候选人情况简表",
    "6. 国家奖学金获奖学生初审名单表(高等学校)",
    "7. 《本专科国家奖学金申请审批表》填写说明",
    "8. 国省奖评审材料模板",
  ],
};

export const SCHOLARSHIP_CLAUSES: Record<string, PresetClause> = {
  target: {
    id: "target",
    page: 1,
    section: "一、评审对象",
    quote: "全日制在校本、专科二年级及以上特别优秀的学生",
    fullText: "一、评审对象：国家奖学金、省政府奖学金评审对象为全日制在校本、专科二年级及以上特别优秀的学生。",
  },
  rank: {
    id: "rank",
    page: 2,
    section: "二、评审条件（六）",
    quote: "国家奖学金参评同学需具备学习成绩排名与综合素质测评成绩排名均位于专业前10%（含10%），且没有不及格科目。省政府奖学金参评同学需具备学习成绩排名与综合素质测评成绩排名均位于专业前15%（含15%），且没有不及格科目",
    fullText:
      "（六）国家奖学金参评同学需具备学习成绩排名与综合素质测评成绩排名均位于专业前10%（含10%），且没有不及格科目。省政府奖学金参评同学需具备学习成绩排名与综合素质测评成绩排名均位于专业前15%（含15%），且没有不及格科目；",
  },
  relax: {
    id: "relax",
    page: 2,
    section: "二、评审条件（七）",
    quote: "学习成绩排名和综合素质测评成绩排名可放宽至前30%（含30%），同时需要提交详细的证明材料（提交复印件）。所有证明材料均需经过学院审查并加盖学院公章，同时出具加盖学院公章的审查通过证明",
    fullText:
      "（七）对在道德风尚、学术研究、学科竞赛、创新发明、社会实践、社会工作、体育竞赛、文艺展演等某一方面表现非常突出的学生，学习成绩排名和综合素质测评成绩排名可放宽至前30%（含30%），同时需要提交详细的证明材料（提交复印件）。所有证明材料均需经过学院审查并加盖学院公章，同时出具加盖学院公章的审查通过证明；",
  },
  physical: {
    id: "physical",
    page: 2,
    section: "二、评审条件（八）",
    quote: "国家学生体质健康标准测试成绩合格（附件1）",
    fullText:
      "（八）积极参加体育锻炼和文娱活动，有健康的身体、良好的卫生习惯和心理素质，达到《国家体育锻炼标准》，国家学生体质健康标准测试成绩合格（附件1）。",
  },
  amount: {
    id: "amount",
    page: 2,
    section: "三、奖励金额",
    quote: "国家奖学金每人奖励10000元，省政府奖学金每人奖励6000元",
    fullText: "三、奖励金额：国家奖学金每人奖励10000元，省政府奖学金每人奖励6000元。",
  },
  defense: {
    id: "defense",
    page: 3,
    section: "四、评审要求（六）",
    quote: "候选人每人准备一份PPT（时长不超过5分钟）进行校级评审答辩",
    fullText:
      "（六）国家奖学金、省政府奖学金候选人需进行公开答辩。候选人每人准备一份PPT（时长不超过5分钟）进行校级评审答辩，内容为主要事迹材料，要求文图清晰、美观，行文简洁、直观。",
  },
  deadline: {
    id: "deadline",
    page: 3,
    section: "四、评审要求（五）（七）",
    quote: "材料报送截止时间为 2026 年 9 月 24 日上午 10 点",
    fullText:
      "（五）学生申请时间统一写：2026年9月17日；推荐人（辅导员或班主任）推荐意见统一写：2026年9月18日；院系意见时间统一写：2026年9月24日。（七）材料报送截止时间为 2026 年 9 月 24 日上午 10 点，电子版发至学生处邮箱 wfitxsc@wfit.edu.cn。",
  },
};

function parsePercent(raw: string): number | null {
  const trimmed = raw.trim().replace(/%$/, "");
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0 || num > 100) return null;
  return num;
}

export function evaluateScholarship(input: ScholarshipInput): ScholarshipEvaluation {
  const userFacts: string[] = [];
  const unknowns: string[] = [];
  const blockers: string[] = [];
  const documentFacts: PresetClause[] = [
    SCHOLARSHIP_CLAUSES.target,
    SCHOLARSHIP_CLAUSES.rank,
    SCHOLARSHIP_CLAUSES.amount,
    SCHOLARSHIP_CLAUSES.deadline,
  ];

  const academic = parsePercent(input.academicRankPercent);
  const comp = parsePercent(input.comprehensiveRankPercent);

  if (input.name.trim()) {
    userFacts.push(`申请人姓名：${input.name.trim()}`);
  }
  if (input.grade === "freshman") {
    userFacts.push("当前年级：一年级（大一）");
    blockers.push("评审对象仅限全日制在校本、专科二年级及以上学生，一年级暂不符合参评对象要求");
  } else if (input.grade === "sophomore_plus") {
    userFacts.push("当前年级：二年级及以上（符合评审对象年级要求）");
  } else {
    unknowns.push("当前年级尚未提供（需确认是否为全日制在校本、专科二年级及以上）");
  }

  if (input.hasFailedCourse === "yes") {
    userFacts.push("成绩记录：存在不及格科目");
    blockers.push("通知明确要求参评同学“没有不及格科目”");
  } else if (input.hasFailedCourse === "no") {
    userFacts.push("成绩记录：无不及格科目");
  } else {
    unknowns.push("是否有不及格科目尚未确认");
  }

  if (input.physicalTestPassed === "no") {
    userFacts.push("体测情况：国家学生体质健康标准测试未合格");
    documentFacts.push(SCHOLARSHIP_CLAUSES.physical);
    blockers.push("通知要求国家学生体质健康标准测试成绩合格（见附件1）");
  } else if (input.physicalTestPassed === "yes") {
    userFacts.push("体测情况：国家学生体质健康标准测试合格");
    documentFacts.push(SCHOLARSHIP_CLAUSES.physical);
  } else {
    unknowns.push("2025年国家学生体质健康标准测试是否合格尚待核对附件1");
  }

  if (academic !== null) userFacts.push(`学习成绩专业排名：前 ${academic}%`);
  else unknowns.push("学习成绩专业排名百分比尚未提供");

  if (comp !== null) userFacts.push(`综合素质测评专业排名：前 ${comp}%`);
  else unknowns.push("综合素质测评专业排名百分比尚未提供");

  if (input.hasOutstandingAchievement === "yes") {
    userFacts.push("突出表现：具备道德风尚/学术研究/学科竞赛/创新发明等突出表现");
    documentFacts.push(SCHOLARSHIP_CLAUSES.relax);
    unknowns.push("突出表现证明材料复印件及加盖学院公章的审查通过证明需向学院确认办理");
  } else if (input.hasOutstandingAchievement === "no") {
    userFacts.push("突出表现：暂无申请放宽排名所需的突出表现证明");
  }

  // Always remind about competitive quotas & defense
  documentFacts.push(SCHOLARSHIP_CLAUSES.defense);
  unknowns.push("各学院推荐名额（附件2）实行差额评审，仍需通过班级提名、学院初审公示（不少于2个工作日）及校级公开答辩");

  if (blockers.length > 0) {
    return {
      headline: "暂不符合本次国家/省政府奖学金部分硬性条件",
      status: "ineligible",
      summary: `${blockers.join("；")}。建议核对最新教务/体测记录，或关注国家励志奖学金、国家助学金等其他资助项目。`,
      documentFacts,
      userFacts,
      unknowns,
    };
  }

  if (academic === null || comp === null) {
    return {
      headline: "已提取核心条款，补充成绩与综测排名后可进一步判断是否达标",
      status: "needs_info",
      summary:
        "国家奖学金（10000元）要求学习成绩与综测均在前10%，省政府奖学金（6000元）要求均在前15%；有突出表现并经学院盖章审查的可放宽至前30%。",
      documentFacts,
      userFacts,
      unknowns,
    };
  }

  const maxRank = Math.max(academic, comp);
  if (maxRank <= 10) {
    return {
      headline: "同时满足国家奖学金（10000元）与省政府奖学金（6000元）成绩门槛",
      status: "eligible",
      summary: `你的学习成绩（前${academic}%）与综测排名（前${comp}%）均在专业前10%以内，满足国奖与省奖常规成绩条件。请重点准备审批表与5分钟公开答辩PPT，注意9月24日上午10点材料报送截止。`,
      documentFacts,
      userFacts,
      unknowns,
    };
  }

  if (maxRank <= 15) {
    return {
      headline: "满足省政府奖学金（6000元）常规门槛；国奖需确认是否符合突出表现放宽条件",
      status: "eligible",
      summary: `你的学习成绩（前${academic}%）与综测排名（前${comp}%）均在专业前15%以内，符合省政府奖学金常规排名要求；如申报国家奖学金，需依据第（七）条突出表现放宽至前30%并提交学院盖章证明。`,
      documentFacts,
      userFacts,
      unknowns,
    };
  }

  if (maxRank <= 30) {
    if (input.hasOutstandingAchievement === "yes") {
      return {
        headline: "可按“突出表现放宽至前30%”通道申报，须提交学院公章审查证明",
        status: "conditional",
        summary: `你的排名（学习前${academic}%、综测前${comp}%）位于前30%以内，结合已确认的突出表现，可依据第二条第（七）款申请放宽；所有证明材料复印件必须经学院审查加盖公章并附审查通过证明。`,
        documentFacts,
        userFacts,
        unknowns,
      };
    }
    return {
      headline: "未达常规前10%/15%门槛；如具备突出表现可申请放宽至前30%",
      status: "conditional",
      summary: `当前排名（学习前${academic}%、综测前${comp}%）超出常规门槛，但仍在30%放宽区间内。若在学科竞赛、学术研究、创新发明、社会实践等方面表现突出，可核实是否能由学院出具公章审查证明。`,
      documentFacts,
      userFacts,
      unknowns,
    };
  }

  return {
    headline: "当前排名超过前30%上限，暂不符合本次国家/省政府奖学金排名要求",
    status: "ineligible",
    summary: `通知规定常规排名需在专业前10%（国奖）或前15%（省奖），突出表现最多放宽至前30%。当前填写的学习（前${academic}%）或综测（前${comp}%）排名超出30%。`,
    documentFacts,
    userFacts,
    unknowns,
  };
}

export function buildScholarshipDraft(kind: "checklist" | "ppt" | "questions", input: ScholarshipInput): string {
  const applicant = input.name.trim() || "（待填写姓名）";
  const rankNote =
    input.academicRankPercent || input.comprehensiveRankPercent
      ? `学习成绩前 ${input.academicRankPercent || "待核实"}%，综合素质测评前 ${input.comprehensiveRankPercent || "待核实"}%`
      : "成绩与综测排名待向教务/辅导员核实";

  if (kind === "checklist") {
    return `# 2025-2026 学年国家/省政府奖学金材料准备清单

- 申请人：${applicant}
- 已确认情况：${rankNote}
- 依据文件：${SCHOLARSHIP_DOCUMENT.docNumber}《${SCHOLARSHIP_DOCUMENT.title}》

## 必交材料与填报要求
1. [ ] 申请审批表：国家奖学金填写《附件3》，省政府奖学金填写《附件4》（参考《附件7》填写说明）
   - 学生申请时间统一填写：**2026年9月17日**
   - 推荐人（辅导员或班主任）意见时间统一填写：**2026年9月18日**
   - 院系意见时间统一填写：**2026年9月24日**
2. [ ] 候选人情况简表：《附件5》（由学院汇总报送纸质版+电子版）
3. [ ] 公开答辩 PPT：时长不超过 **5 分钟**，重点呈现主要事迹，图文清晰简洁
${
  input.hasOutstandingAchievement === "yes"
    ? "4. [ ] 突出表现证明材料复印件（须经学院审查加盖学院公章）+ 加盖学院公章的审查通过证明\n"
    : "4. [ ] 如需适用“放宽至前30%”条款，须准备突出表现证明复印件及学院公章审查通过证明（待确认）\n"
}5. [ ] 核对《附件1》2025年国家学生体质健康标准测试成绩是否合格

## 报送节点（学院统一报送）
- 截止时间：**2026年9月24日上午10点**
- 纸质版：主校区（青州）行政楼111 / 中心校区（潍坊）思远大厦N505室
- 电子版：wfitxsc@wfit.edu.cn`;
  }

  if (kind === "ppt") {
    return `# 校级公开答辩 PPT 提纲（≤ 5 分钟）

- 答辩人：${applicant}
- 依据要求：${SCHOLARSHIP_DOCUMENT.docNumber} 第四条（六）“每人准备一份PPT（时长不超过5分钟），内容为主要事迹材料，文图清晰、美观，行文简洁、直观”

## 建议结构（共 5 页，约 4 分 30 秒）
1. **封面与个人概况（30秒）**：姓名、学院专业、年级、${rankNote}
2. **学业表现与学习方法（60秒）**：核心课程成绩、无不及格科目情况（待补充具体数据）
3. **科研/竞赛/实践突出事迹（90秒）**：${
      input.hasOutstandingAchievement === "yes"
        ? "重点展示已确认的突出表现成果及学院审核证明要点"
        : "按时间线列出最具代表性的1–2项成果（待补充）"
    }
4. **思想品德、体测与社会工作（45秒）**：班级/志愿服务、体测合格与综合发展情况
5. **未来规划与致谢（45秒）**：下一学年目标与感恩致谢`;
  }

  return `# 待向辅导员 / 学院核实的问题清单

- 咨询人：${applicant}
- 依据文件：${SCHOLARSHIP_DOCUMENT.docNumber}

1. 本学院《附件2》2025-2026学年国家奖学金、省政府奖学金具体推荐名额是多少？学院内部提交截止时间是否早于学校9月24日上午10点？
2. 我的《附件1》2025年国家学生体质健康标准测试成绩是否已确认合格？
3. 当前学习成绩排名与综合素质测评排名的官方计算口径及具体位次（目前填写：${rankNote}）是否准确？
4. 若需依据第二条第（七）款申请“突出表现放宽至前30%”，学院审查并加盖公章及出具审查通过证明的办理流程与截止时间是什么？
5. 学院初审名单公示（不少于2个工作日）及校级公开答辩的具体时间安排如何？`;
}
