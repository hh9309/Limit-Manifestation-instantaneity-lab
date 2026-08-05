import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route for calculus diagnosis
  app.post("/api/diagnose", async (req, res) => {
    try {
      const { funcName, expression, x0, deltaX, slopeSecant, slopeTangent, isSingular, leftSlope, rightSlope } = req.body;

      let singularityInfo = "";
      if (isSingular) {
        singularityInfo = `当前处于奇异或不可导点深度检查状态：左极限割线斜率大约为 ${leftSlope}，右极限割线斜率大约为 ${rightSlope}。`;
      }

      const prompt = `你是一位卓越且极具教育家情怀的微积分金牌导师，正在引导一个正在寻找“瞬时之瞬”极限极限奥秘的学生。
当前学生正在“瞬时之幻”互动实验中滑动滑块探索：
- 探索函数：${funcName} (${expression})
- 考察点位 x₀ = ${x0}
- 当前微调间距 Δx = ${deltaX} (当且仅当 Δx 趋近于 0 时，割线逼近切线)
- 当前割线斜率 k_割 = ${slopeSecant !== null ? slopeSecant.toFixed(6) : "未定义"}
- 当前理论切线斜率 k_切 = ${slopeTangent !== null ? slopeTangent.toFixed(6) : "不存在/无限大/未定义"}
${singularityInfo}

请用通俗生动、富有启发性及数学严谨性的中文（简体中文），为学生撰写一份“大师级AI诊断与洞察”：
1. **深度原理解析**：剖析当前状态下 Δx 的缩减对“割线逼近切线”过程的物理与几何意义。
2. **“以直代曲”微观解释**：向学生描述在“微观数字放大镜（数字显微镜）”下他们能看到什么？若可导，解释为什么曲线在放大镜下变成了直线（局部线性化）；若在绝对不可导的奇异点（如其 $|x|$ 的尖点或 $\sin(1/x)$ 的无限震荡），深度剖析微观放大镜中不屈的曲率、尖角或乱颤的原理。
3. **思维冲突诊断**：如果是奇异点（左斜率 ≠ 右斜率），引导他们理解为什么在此处极限不可达，从而帮他们摆脱“所有连续点都可导”的常见思维定势。
4. **下一步探索建议**：启发下一步行动（比如进一步精细拖拽、调整考察点位、或切换至其他有趣函数）。

请让文章充满诗意与学术美感，使用结构清晰的排版。`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      const explanation = response.text || "无法生成讲解，请稍后重试。";
      res.json({ success: true, explanation });
    } catch (error: any) {
      console.error("DIAGNOSE_ERROR:", error);
      res.status(500).json({ success: false, error: error.message || "服务器诊断产生未知故障" });
    }
  });

  // API Route for general calculus dynamic Q&A of the AI Insights Assistant
  app.post("/api/insights", async (req, res) => {
    try {
      const { question, history, currentFunc } = req.body;

      const systemPrompt = `你是一位享誉学术界的殿堂微积分金牌导师与数理哲学家。你擅长以无比通俗、生动形象且极具启发性与诗意美感的方式解答关于极限、无穷小量、微分学、积分学以及广义数学物理的问题。
当前系统处于“瞬时之幻”微积分互动探索实验中（The Flash of Instantaneity）。
用户正在向你提问。如果可能，你可以结合他们当前可能正在考察的数学模型（如：${currentFunc ? currentFunc.name + " (" + currentFunc.expression + ")" : "微积分通用函数"}）来予以直观例证，带领他们深入洞察。

请遵循以下专业指导进行解答：
1. **趣味性与诗意味道**：用精妙的比喻（比如将 Δx -> 0 比作显微镜下的无限拉近，或者是量子态的退相干）来解释生硬的数学公式。
2. **严谨度与推导细节**：对于核心概念（如黎曼和收敛、奇异点振荡、导数、连续与可导的关系），保持高数学精确度与逻辑。
3. **格式排版美观**：使用清晰的标题、强调词和精美的 Markdown、Latex 公式格式来编排文本。如果是代码或公式，请用标准格式包裹，确保排版极其利于阅读，赏心悦目。
4. **互动启发**：以亦师亦友、循循善诱、热忱和蔼的语气来回答，鼓励并在回答后设计一两个巧妙、趣味性的拓展思考小问题，激励学生去验证、思考并继续拖拽互动探索。

请在此基础上解答用户的问题："${question}"`;

      // Build chat sequence if history is present to preserve continuous dialogue
      const contentsList: any[] = [];
      if (history && Array.isArray(history)) {
        history.forEach((h: any) => {
          contentsList.push({
            role: h.role === "user" ? "user" : "model",
            parts: [{ text: h.content }]
          });
        });
      }
      contentsList.push({
        role: "user",
        parts: [{ text: systemPrompt }]
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: contentsList,
      });

      const text = response.text || "助手机理发生了微弱的电磁干扰，未能提取出深刻的见解。请您再次发送。";
      res.json({ success: true, text });
    } catch (error: any) {
      console.error("INSIGHTS_ERROR:", error);
      res.status(500).json({ success: false, error: error.message || "学术助手计算突触过载故障" });
    }
  });

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
