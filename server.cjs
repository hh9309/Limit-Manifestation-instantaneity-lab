var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_vite = require("vite");
var import_genai = require("@google/genai");
var import_dotenv = __toESM(require("dotenv"), 1);
import_dotenv.default.config();
var ai = new import_genai.GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build"
    }
  }
});
async function startServer() {
  const app = (0, import_express.default)();
  const PORT = 3e3;
  app.use(import_express.default.json());
  app.post("/api/diagnose", async (req, res) => {
    try {
      const { funcName, expression, x0, deltaX, slopeSecant, slopeTangent, isSingular, leftSlope, rightSlope } = req.body;
      let singularityInfo = "";
      if (isSingular) {
        singularityInfo = `\u5F53\u524D\u5904\u4E8E\u5947\u5F02\u6216\u4E0D\u53EF\u5BFC\u70B9\u6DF1\u5EA6\u68C0\u67E5\u72B6\u6001\uFF1A\u5DE6\u6781\u9650\u5272\u7EBF\u659C\u7387\u5927\u7EA6\u4E3A ${leftSlope}\uFF0C\u53F3\u6781\u9650\u5272\u7EBF\u659C\u7387\u5927\u7EA6\u4E3A ${rightSlope}\u3002`;
      }
      const prompt = `\u4F60\u662F\u4E00\u4F4D\u5353\u8D8A\u4E14\u6781\u5177\u6559\u80B2\u5BB6\u60C5\u6000\u7684\u5FAE\u79EF\u5206\u91D1\u724C\u5BFC\u5E08\uFF0C\u6B63\u5728\u5F15\u5BFC\u4E00\u4E2A\u6B63\u5728\u5BFB\u627E\u201C\u77AC\u65F6\u4E4B\u77AC\u201D\u6781\u9650\u6781\u9650\u5965\u79D8\u7684\u5B66\u751F\u3002
\u5F53\u524D\u5B66\u751F\u6B63\u5728\u201C\u77AC\u65F6\u4E4B\u5E7B\u201D\u4E92\u52A8\u5B9E\u9A8C\u4E2D\u6ED1\u52A8\u6ED1\u5757\u63A2\u7D22\uFF1A
- \u63A2\u7D22\u51FD\u6570\uFF1A${funcName} (${expression})
- \u8003\u5BDF\u70B9\u4F4D x\u2080 = ${x0}
- \u5F53\u524D\u5FAE\u8C03\u95F4\u8DDD \u0394x = ${deltaX} (\u5F53\u4E14\u4EC5\u5F53 \u0394x \u8D8B\u8FD1\u4E8E 0 \u65F6\uFF0C\u5272\u7EBF\u903C\u8FD1\u5207\u7EBF)
- \u5F53\u524D\u5272\u7EBF\u659C\u7387 k_\u5272 = ${slopeSecant !== null ? slopeSecant.toFixed(6) : "\u672A\u5B9A\u4E49"}
- \u5F53\u524D\u7406\u8BBA\u5207\u7EBF\u659C\u7387 k_\u5207 = ${slopeTangent !== null ? slopeTangent.toFixed(6) : "\u4E0D\u5B58\u5728/\u65E0\u9650\u5927/\u672A\u5B9A\u4E49"}
${singularityInfo}

\u8BF7\u7528\u901A\u4FD7\u751F\u52A8\u3001\u5BCC\u6709\u542F\u53D1\u6027\u53CA\u6570\u5B66\u4E25\u8C28\u6027\u7684\u4E2D\u6587\uFF08\u7B80\u4F53\u4E2D\u6587\uFF09\uFF0C\u4E3A\u5B66\u751F\u64B0\u5199\u4E00\u4EFD\u201C\u5927\u5E08\u7EA7AI\u8BCA\u65AD\u4E0E\u6D1E\u5BDF\u201D\uFF1A
1. **\u6DF1\u5EA6\u539F\u7406\u89E3\u6790**\uFF1A\u5256\u6790\u5F53\u524D\u72B6\u6001\u4E0B \u0394x \u7684\u7F29\u51CF\u5BF9\u201C\u5272\u7EBF\u903C\u8FD1\u5207\u7EBF\u201D\u8FC7\u7A0B\u7684\u7269\u7406\u4E0E\u51E0\u4F55\u610F\u4E49\u3002
2. **\u201C\u4EE5\u76F4\u4EE3\u66F2\u201D\u5FAE\u89C2\u89E3\u91CA**\uFF1A\u5411\u5B66\u751F\u63CF\u8FF0\u5728\u201C\u5FAE\u89C2\u6570\u5B57\u653E\u5927\u955C\uFF08\u6570\u5B57\u663E\u5FAE\u955C\uFF09\u201D\u4E0B\u4ED6\u4EEC\u80FD\u770B\u5230\u4EC0\u4E48\uFF1F\u82E5\u53EF\u5BFC\uFF0C\u89E3\u91CA\u4E3A\u4EC0\u4E48\u66F2\u7EBF\u5728\u653E\u5927\u955C\u4E0B\u53D8\u6210\u4E86\u76F4\u7EBF\uFF08\u5C40\u90E8\u7EBF\u6027\u5316\uFF09\uFF1B\u82E5\u5728\u7EDD\u5BF9\u4E0D\u53EF\u5BFC\u7684\u5947\u5F02\u70B9\uFF08\u5982\u5176 $|x|$ \u7684\u5C16\u70B9\u6216 $sin(1/x)$ \u7684\u65E0\u9650\u9707\u8361\uFF09\uFF0C\u6DF1\u5EA6\u5256\u6790\u5FAE\u89C2\u653E\u5927\u955C\u4E2D\u4E0D\u5C48\u7684\u66F2\u7387\u3001\u5C16\u89D2\u6216\u4E71\u98A4\u7684\u539F\u7406\u3002
3. **\u601D\u7EF4\u51B2\u7A81\u8BCA\u65AD**\uFF1A\u5982\u679C\u662F\u5947\u5F02\u70B9\uFF08\u5DE6\u659C\u7387 \u2260 \u53F3\u659C\u7387\uFF09\uFF0C\u5F15\u5BFC\u4ED6\u4EEC\u7406\u89E3\u4E3A\u4EC0\u4E48\u5728\u6B64\u5904\u6781\u9650\u4E0D\u53EF\u8FBE\uFF0C\u4ECE\u800C\u5E2E\u4ED6\u4EEC\u6446\u8131\u201C\u6240\u6709\u8FDE\u7EED\u70B9\u90FD\u53EF\u5BFC\u201D\u7684\u5E38\u89C1\u601D\u7EF4\u5B9A\u52BF\u3002
4. **\u4E0B\u4E00\u6B65\u63A2\u7D22\u5EFA\u8BAE**\uFF1A\u542F\u53D1\u4E0B\u4E00\u6B65\u884C\u52A8\uFF08\u6BD4\u5982\u8FDB\u4E00\u6B65\u7CBE\u7EC6\u62D6\u62FD\u3001\u8C03\u6574\u8003\u5BDF\u70B9\u4F4D\u3001\u6216\u5207\u6362\u81F3\u5176\u4ED6\u6709\u8DA3\u51FD\u6570\uFF09\u3002

\u8BF7\u8BA9\u6587\u7AE0\u5145\u6EE1\u8BD7\u610F\u4E0E\u5B66\u672F\u7F8E\u611F\uFF0C\u4F7F\u7528\u7ED3\u6784\u6E05\u6670\u7684\u6392\u7248\u3002`;
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt
      });
      const explanation = response.text || "\u65E0\u6CD5\u751F\u6210\u8BB2\u89E3\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002";
      res.json({ success: true, explanation });
    } catch (error) {
      console.error("DIAGNOSE_ERROR:", error);
      res.status(500).json({ success: false, error: error.message || "\u670D\u52A1\u5668\u8BCA\u65AD\u4EA7\u751F\u672A\u77E5\u6545\u969C" });
    }
  });
  app.post("/api/insights", async (req, res) => {
    try {
      const { question, history, currentFunc } = req.body;
      const systemPrompt = `\u4F60\u662F\u4E00\u4F4D\u4EAB\u8A89\u5B66\u672F\u754C\u7684\u6BBF\u5802\u5FAE\u79EF\u5206\u91D1\u724C\u5BFC\u5E08\u4E0E\u6570\u7406\u54F2\u5B66\u5BB6\u3002\u4F60\u64C5\u957F\u4EE5\u65E0\u6BD4\u901A\u4FD7\u3001\u751F\u52A8\u5F62\u8C61\u4E14\u6781\u5177\u542F\u53D1\u6027\u4E0E\u8BD7\u610F\u7F8E\u611F\u7684\u65B9\u5F0F\u89E3\u7B54\u5173\u4E8E\u6781\u9650\u3001\u65E0\u7A77\u5C0F\u91CF\u3001\u5FAE\u5206\u5B66\u3001\u79EF\u5206\u5B66\u4EE5\u53CA\u5E7F\u4E49\u6570\u5B66\u7269\u7406\u7684\u95EE\u9898\u3002
\u5F53\u524D\u7CFB\u7EDF\u5904\u4E8E\u201C\u77AC\u65F6\u4E4B\u5E7B\u201D\u5FAE\u79EF\u5206\u4E92\u52A8\u63A2\u7D22\u5B9E\u9A8C\u4E2D\uFF08The Flash of Instantaneity\uFF09\u3002
\u7528\u6237\u6B63\u5728\u5411\u4F60\u63D0\u95EE\u3002\u5982\u679C\u53EF\u80FD\uFF0C\u4F60\u53EF\u4EE5\u7ED3\u5408\u4ED6\u4EEC\u5F53\u524D\u53EF\u80FD\u6B63\u5728\u8003\u5BDF\u7684\u6570\u5B66\u6A21\u578B\uFF08\u5982\uFF1A${currentFunc ? currentFunc.name + " (" + currentFunc.expression + ")" : "\u5FAE\u79EF\u5206\u901A\u7528\u51FD\u6570"}\uFF09\u6765\u4E88\u4EE5\u76F4\u89C2\u4F8B\u8BC1\uFF0C\u5E26\u9886\u4ED6\u4EEC\u6DF1\u5165\u6D1E\u5BDF\u3002

\u8BF7\u9075\u5FAA\u4EE5\u4E0B\u4E13\u4E1A\u6307\u5BFC\u8FDB\u884C\u89E3\u7B54\uFF1A
1. **\u8DA3\u5473\u6027\u4E0E\u8BD7\u610F\u5473\u9053**\uFF1A\u7528\u7CBE\u5999\u7684\u6BD4\u55BB\uFF08\u6BD4\u5982\u5C06 \u0394x -> 0 \u6BD4\u4F5C\u663E\u5FAE\u955C\u4E0B\u7684\u65E0\u9650\u62C9\u8FD1\uFF0C\u6216\u8005\u662F\u91CF\u5B50\u6001\u7684\u9000\u76F8\u5E72\uFF09\u6765\u89E3\u91CA\u751F\u786C\u7684\u6570\u5B66\u516C\u5F0F\u3002
2. **\u4E25\u8C28\u5EA6\u4E0E\u63A8\u5BFC\u7EC6\u8282**\uFF1A\u5BF9\u4E8E\u6838\u5FC3\u6982\u5FF5\uFF08\u5982\u9ECE\u66FC\u548C\u6536\u655B\u3001\u5947\u5F02\u70B9\u632F\u8361\u3001\u5BFC\u6570\u3001\u8FDE\u7EED\u4E0E\u53EF\u5BFC\u7684\u5173\u7CFB\uFF09\uFF0C\u4FDD\u6301\u9AD8\u6570\u5B66\u7CBE\u786E\u5EA6\u4E0E\u903B\u8F91\u3002
3. **\u683C\u5F0F\u6392\u7248\u7F8E\u89C2**\uFF1A\u4F7F\u7528\u6E05\u6670\u7684\u6807\u9898\u3001\u5F3A\u8C03\u8BCD\u548C\u7CBE\u7F8E\u7684 Markdown\u3001Latex \u516C\u5F0F\u683C\u5F0F\u6765\u7F16\u6392\u6587\u672C\u3002\u5982\u679C\u662F\u4EE3\u7801\u6216\u516C\u5F0F\uFF0C\u8BF7\u7528\u6807\u51C6\u683C\u5F0F\u5305\u88F9\uFF0C\u786E\u4FDD\u6392\u7248\u6781\u5176\u5229\u4E8E\u9605\u8BFB\uFF0C\u8D4F\u5FC3\u60A6\u76EE\u3002
4. **\u4E92\u52A8\u542F\u53D1**\uFF1A\u4EE5\u4EA6\u5E08\u4EA6\u53CB\u3001\u5FAA\u5FAA\u5584\u8BF1\u3001\u70ED\u5FF1\u548C\u853C\u7684\u8BED\u6C14\u6765\u56DE\u7B54\uFF0C\u9F13\u52B1\u5E76\u5728\u56DE\u7B54\u540E\u8BBE\u8BA1\u4E00\u4E24\u4E2A\u5DE7\u5999\u3001\u8DA3\u5473\u6027\u7684\u62D3\u5C55\u601D\u8003\u5C0F\u95EE\u9898\uFF0C\u6FC0\u52B1\u5B66\u751F\u53BB\u9A8C\u8BC1\u3001\u601D\u8003\u5E76\u7EE7\u7EED\u62D6\u62FD\u4E92\u52A8\u63A2\u7D22\u3002

\u8BF7\u5728\u6B64\u57FA\u7840\u4E0A\u89E3\u7B54\u7528\u6237\u7684\u95EE\u9898\uFF1A"${question}"`;
      const contentsList = [];
      if (history && Array.isArray(history)) {
        history.forEach((h) => {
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
        contents: contentsList
      });
      const text = response.text || "\u52A9\u624B\u673A\u7406\u53D1\u751F\u4E86\u5FAE\u5F31\u7684\u7535\u78C1\u5E72\u6270\uFF0C\u672A\u80FD\u63D0\u53D6\u51FA\u6DF1\u523B\u7684\u89C1\u89E3\u3002\u8BF7\u60A8\u518D\u6B21\u53D1\u9001\u3002";
      res.json({ success: true, text });
    } catch (error) {
      console.error("INSIGHTS_ERROR:", error);
      res.status(500).json({ success: false, error: error.message || "\u5B66\u672F\u52A9\u624B\u8BA1\u7B97\u7A81\u89E6\u8FC7\u8F7D\u6545\u969C" });
    }
  });
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
//# sourceMappingURL=server.cjs.map
