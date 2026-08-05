import { useState, useEffect } from "react";
import { FUNCTIONS_PRESETS } from "./data";
import { MathFunctionPreset } from "./types";
import { getLLMConfig, callLLM } from "./lib/llm";
import { MathCanvas } from "./components/MathCanvas";
import { ZoomView } from "./components/ZoomView";
import { MathFormula } from "./components/MathFormula";
import { ControlPanel } from "./components/ControlPanel";
import { KnowledgeGuides } from "./components/KnowledgeGuides";
import { AiDiagnosticResult } from "./components/AiDiagnosticResult";
import { IntegralCanvas } from "./components/IntegralCanvas";
import { AiInsightsAssistant } from "./components/AiInsightsAssistant";
import { MutualVerification } from "./components/MutualVerification";
import { DifferentialCasesLibrary } from "./components/DifferentialCasesLibrary";

export default function App() {
  const [currentFn, setCurrentFn] = useState<MathFunctionPreset>(FUNCTIONS_PRESETS[0]);
  const [x0, setX0] = useState<number>(FUNCTIONS_PRESETS[0].defaultX0);
  const [deltaX, setDeltaX] = useState<number>(0.8);
  const [isSnapped, setIsSnapped] = useState<boolean>(false);
  const [aiOutput, setAiOutput] = useState<string>("");
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [activeSlice, setActiveSlice] = useState<"differential" | "integral" | "mutual-verification" | "ai-insight">("differential");

  const [isParadoxMode, setIsParadoxMode] = useState<boolean>(false);
  const [backedUpFn, setBackedUpFn] = useState<MathFunctionPreset | null>(null);

  useEffect(() => {
    if (currentFn.id !== "weierstrass") {
      setIsParadoxMode(false);
    } else {
      setIsParadoxMode(true);
    }
  }, [currentFn]);

  const toggleParadoxMode = () => {
    if (currentFn.id !== "weierstrass") {
      setBackedUpFn(currentFn);
      const weierstrassFn = FUNCTIONS_PRESETS.find(f => f.id === "weierstrass");
      if (weierstrassFn) {
        setCurrentFn(weierstrassFn);
        setX0(weierstrassFn.defaultX0);
        setDeltaX(0.8);
        setIsSnapped(false);
        setIsParadoxMode(true);
      }
    } else {
      if (backedUpFn && backedUpFn.id !== "weierstrass") {
        setCurrentFn(backedUpFn);
        setX0(backedUpFn.defaultX0);
      } else {
        const defaultFn = FUNCTIONS_PRESETS[0];
        setCurrentFn(defaultFn);
        setX0(defaultFn.defaultX0);
      }
      setDeltaX(0.8);
      setIsSnapped(false);
      setIsParadoxMode(false);
    }
  };

  // Trigger server-side or client-side Gemini calculus explainer
  const handleDiagnose = async () => {
    setIsAiLoading(true);
    setAiOutput("");
    
    try {
      const isSingular =
        (currentFn.id === "abs" || currentFn.id === "sin_one_over_x" || currentFn.id === "vertical_tangent") &&
        Math.abs(x0) < 0.05;

      const yA = currentFn.eval(x0);
      const yB = currentFn.eval(x0 + deltaX);
      const activeDx = isSnapped ? 0 : deltaX;
      
      const calcSecant = activeDx !== 0 ? (yB - yA) / activeDx : (currentFn.leftDerivativeAt(x0) || 0);
      const calcTangent = currentFn.leftDerivativeAt(x0);

      const localConfig = getLLMConfig();
      if (localConfig && localConfig.apiKey && localConfig.apiKey.trim()) {
        // We have a direct browser key, let's call the LLM directly!
        let singularityInfo = "";
        if (isSingular) {
          singularityInfo = `当前处于奇异或不可导点深度检查状态：左极限割线斜率大约为 ${currentFn.leftDerivativeAt(x0)}，右极限割线斜率大约为 ${currentFn.rightDerivativeAt(x0)}。`;
        }

        const systemPrompt = "你是一位卓越且极具教育家情怀的微积分金牌导师，正在引导一个正在寻找“瞬时之瞬”极限极限奥秘的学生。";
        const prompt = `当前学生正在“瞬时之幻”互动实验中滑动滑块探索：
- 探索函数：${currentFn.name} (${currentFn.expression})
- 考察点位 x₀ = ${x0}
- 当前微调间距 Δx = ${activeDx} (当且仅当 Δx 趋近于 0 时，割线逼近切线)
- 当前割线斜率 k_割 = ${calcSecant !== null ? calcSecant.toFixed(6) : "未定义"}
- 当前理论切线斜率 k_切 = ${calcTangent !== null ? calcTangent.toFixed(6) : "不存在/无限大/未定义"}
${singularityInfo}

请用通俗生动、富有启发性及数学严谨性的中文（简体中文），为学生撰写一份“大师级AI诊断与洞察”：
1. **深度原理解析**：剖析当前状态下 Δx 的缩减对“割线逼近切线”过程的物理与几何意义。
2. **“以直代曲”微观解释**：向学生描述在“微观数字放大镜（数字显微镜）”下他们能看到什么？若可导，解释为什么曲线在放大镜下变成了直线（局部线性化）；若在绝对不可导的奇异点（如其 $|x|$ 的尖点或 $\sin(1/x)$ 的无限震荡），深度剖析微观放大镜中不屈的曲率、尖角或乱颤的原理。
3. **思维冲突诊断**：如果是奇异点（左斜率 ≠ 右斜率），引导他们理解为什么在此处极限不可达，从而帮他们摆脱“所有连续点都可导”的常见思维定势。
4. **下一步探索建议**：启发下一步行动（比如进一步精细拖拽、调整考察点位、或切换至其他有趣函数）。

请让文章充满诗意与学术美感，使用结构清晰的排版。`;

        const text = await callLLM(localConfig, systemPrompt, [], prompt);
        setAiOutput(text);
      } else {
        // Fallback to server-side preview endpoint if no client key is set
        const response = await fetch("/api/diagnose", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            funcName: currentFn.name,
            expression: currentFn.expression,
            x0: x0,
            deltaX: activeDx,
            slopeSecant: calcSecant,
            slopeTangent: calcTangent,
            isSingular,
            leftSlope: currentFn.leftDerivativeAt(x0),
            rightSlope: currentFn.rightDerivativeAt(x0),
          }),
        });

        const data = await response.json();
        if (data.success) {
          setAiOutput(data.explanation);
        } else {
          setAiOutput(`❌ 诊断服务反馈故障: ${data.error} \n\n💡 若您在 GitHub Pages 静态网站上使用，请切换到 “AI洞察助手” 页面并在右上角 ⚙️ 齿轮配置并保存您的个人 API Key。`);
        }
      }
    } catch (error: any) {
      setAiOutput(`❌ AI诊断通信连接异常: ${error.message} \n\n💡 提示：若您已将应用部署至 GitHub Pages 静态主机，由于没有内置后端，请务必先切换到 “AI洞察助手” 页签，并在其右上角点击 ⚙️ 齿轮符号输入大模型 API Key 即可在此直接请求模型！`);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleClearAi = () => {
    setAiOutput("");
  };

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-[#2C3E50] font-sans flex flex-col selection:bg-indigo-50 selection:text-indigo-950">
      {/* Structural Header Area */}
      <header className="bg-white/70 backdrop-blur-md border-b border-[#E8E4E1] py-4 px-6 md:px-8 sticky top-0 z-30 border-b">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xl">🔮</span>
              <h1 className="text-xl font-serif font-normal text-[#1A1A1A] tracking-tight">
                瞬时之幻 <span className="text-[#A0A0A0] font-serif font-light text-sm italic ml-1">The Flash of Instantaneity</span>
              </h1>
            </div>
            <p className="text-[11px] text-[#707070] mt-1 max-w-2xl leading-relaxed">
              微积分极限与奇异点交互式探索实验室。通过拖拽滑动、等距放大、无穷积分求和仿真与 AI 双侧洞察，直观见证极限的“量子跃迁”，领悟以直代曲与微积相通的数学精巧。
            </p>
          </div>
          <div className="flex items-center space-x-3 text-[10px] uppercase bg-[#F9F8F7] border border-[#E8E4E1] tracking-widest font-bold rounded-full px-4 py-1.5 shadow-2xs">
            <div className="w-2 h-2 rounded-full bg-[#3498DB] animate-pulse" />
            <span className="text-[#707070]">实验室状态：已挂载</span>
          </div>
        </div>
      </header>

      {/* Slices Navigation / Segmented Subheader 控制栏 */}
      <div className="bg-white/80 border-b border-[#E8E4E1] py-3 px-6 sticky top-[73px] z-25 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <span className="text-[10px] font-bold tracking-widest uppercase text-[#95A5A6] select-none hidden md:inline">
            🔬 瞬时之幻主标题行切片栏：
          </span>
          <div className="bg-[#FAF8F5] border border-[#E8E4E1] p-1 rounded-full flex space-x-1 shadow-3xs w-full sm:w-auto">
            <button
              onClick={() => setActiveSlice("differential")}
              className={`flex-1 sm:flex-none px-4 py-1.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 select-none ${
                activeSlice === "differential"
                  ? "bg-[#2C3E50] text-white shadow-2xs"
                  : "text-[#707070] hover:bg-gray-100 hover:text-[#1A1A1A]"
              }`}
            >
              <span>📈</span>
              <span>微分学</span>
            </button>
            <button
              onClick={() => setActiveSlice("integral")}
              className={`flex-1 sm:flex-none px-4 py-1.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 select-none ${
                activeSlice === "integral"
                  ? "bg-[#E67E22] text-white shadow-2xs"
                  : "text-[#707070] hover:bg-gray-100 hover:text-[#1A1A1A]"
              }`}
            >
              <span>📊</span>
              <span>积分学</span>
            </button>
            <button
              onClick={() => setActiveSlice("mutual-verification")}
              className={`flex-1 sm:flex-none px-4 py-1.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 select-none ${
                activeSlice === "mutual-verification"
                  ? "bg-gradient-to-r from-[#4F46E5] to-[#F97316] text-white shadow-2xs font-extrabold"
                  : "text-[#707070] hover:bg-gray-100 hover:text-[#1A1A1A]"
              }`}
            >
              <span className="animate-pulse">🧪</span>
              <span>微积互证</span>
            </button>
            <button
              onClick={() => setActiveSlice("ai-insight")}
              className={`flex-1 sm:flex-none px-4 py-1.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 select-none ${
                activeSlice === "ai-insight"
                  ? "bg-indigo-600 text-white shadow-2xs"
                  : "text-[#707070] hover:bg-gray-100 hover:text-[#1A1A1A]"
              }`}
            >
              <span>🔮</span>
              <span>AI洞察助手</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Container Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 lg:p-8 flex flex-col">
        {activeSlice === "differential" && (
          <div className="space-y-8 flex-col flex-1">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8 flex-1 animate-fade-in">
              {/* Left Interactive Graph Column */}
              <div className="lg:col-span-7 space-y-6 md:space-y-8 flex flex-col">
                {/* Main Workspace Canvas */}
                <div className="flex-1 min-h-[440px] flex flex-col">
                  <MathCanvas
                    currentFn={currentFn}
                    x0={x0}
                    setX0={setX0}
                    deltaX={deltaX}
                    setDeltaX={setDeltaX}
                    isSnapped={isSnapped}
                    setIsSnapped={setIsSnapped}
                  />
                </div>

                {/* Microscopic Observer & Formula Details Card */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <ZoomView
                    currentFn={currentFn}
                    x0={x0}
                    deltaX={deltaX}
                    isSnapped={isSnapped}
                  />
                  <MathFormula
                    currentFn={currentFn}
                    x0={x0}
                    deltaX={deltaX}
                    isSnapped={isSnapped}
                  />
                </div>

                {/* AI Doctor Explainer Feed */}
                <AiDiagnosticResult
                  explanation={aiOutput}
                  isLoading={isAiLoading}
                  onClear={handleClearAi}
                />
              </div>

              {/* Right Controls, Calculations & Documentation Guides Column */}
              <div className="lg:col-span-5 space-y-6 md:space-y-8 flex flex-col">
                {/* Main Controls Hub */}
                <div className="flex-1">
                  <ControlPanel
                    currentFn={currentFn}
                    setCurrentFn={setCurrentFn}
                    x0={x0}
                    setX0={setX0}
                    deltaX={deltaX}
                    setDeltaX={setDeltaX}
                    isSnapped={isSnapped}
                    setIsSnapped={setIsSnapped}
                    onDiagnose={handleDiagnose}
                    aiOutput={aiOutput}
                    isAiLoading={isAiLoading}
                    isParadoxMode={isParadoxMode}
                    toggleParadoxMode={toggleParadoxMode}
                  />
                </div>
              </div>
            </div>

            {/* Academic Knowledge & Experiment Tutorials Guide Flat Bottom Section */}
            <div className="mt-8 border-t border-[#E8E4E1] pt-8 space-y-8 animate-fade-in">
              <KnowledgeGuides />
              <DifferentialCasesLibrary />
            </div>
          </div>
        )}

        {activeSlice === "integral" && (
          <div className="flex-1 flex flex-col h-full min-h-[480px]">
            <IntegralCanvas
              currentFn={currentFn}
              setCurrentFn={setCurrentFn}
            />
          </div>
        )}

        {activeSlice === "mutual-verification" && (
          <div className="flex-1 max-w-5xl w-full mx-auto animate-fade-in">
            <MutualVerification />
          </div>
        )}

        {activeSlice === "ai-insight" && (
          <div className="flex-1 max-w-5xl w-full mx-auto">
            <AiInsightsAssistant
              currentFn={currentFn}
            />
          </div>
        )}
      </main>

      {/* Simplified classy footer */}
      <footer className="border-t border-[#E8E4E1] bg-white flex items-center justify-between py-4 px-6 md:px-8 text-[9px] uppercase tracking-widest font-bold text-[#A0A0A0] mt-auto select-none">
        <div className="flex gap-4">
          <span>Session: Calculus_01_A</span>
          <span className="text-[#A0A0A0]">Ready for input</span>
        </div>
        <div className="flex gap-4 hidden sm:flex">
          <span className="text-[#3498DB]">Precision: 64-bit</span>
          <span>Visualizer Engine: Canvas_v2d</span>
        </div>
      </footer>
    </div>
  );
}
