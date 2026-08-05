import React, { useState, useRef, useEffect } from "react";
import { MarkdownWithLatex } from "./MarkdownWithLatex";
import { Send, Trash2, HelpCircle, Bot, Sparkles, User, RefreshCw, Settings, Eye, EyeOff, Check } from "lucide-react";
import { MathFunctionPreset } from "../types";
import { getLLMConfig, saveLLMConfig, callLLM, LLMConfig } from "../lib/llm";

interface Message {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: Date;
}

interface AiInsightsAssistantProps {
  currentFn: MathFunctionPreset;
}

const QUICK_QUESTIONS = [
  {
    icon: "🌀",
    text: "什么是黎曼和的极限？它是如何缝合逼近定积分的？",
  },
  {
    icon: "⚡",
    text: "连续点一定可导吗？有哪些有趣的奇异点或不可导的反例？",
  },
  {
    icon: "🎓",
    text: "如何形象地理解微分 dx 与积分 ∫ 之间的对立与统一之美？",
  },
  {
    icon: "🔬",
    text: "对于正弦震荡局部极值拓扑波（sin(1/x)），为什么在 x=0 处极限不存在？",
  }
];

export const AiInsightsAssistant: React.FC<AiInsightsAssistantProps> = ({
  currentFn,
}) => {
  const [config, setConfig] = useState<LLMConfig>(getLLMConfig());
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [inputKey, setInputKey] = useState<string>(config.apiKey);
  const [selectedProvider, setSelectedProvider] = useState<"gemini" | "deepseek">(config.provider);
  const [selectedModel, setSelectedModel] = useState<"gemini-2.5-flash" | "deepseek-v4-pro">(config.model);
  const [showKeyText, setShowKeyText] = useState<boolean>(false);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "model",
      content: `### 🔮 欢迎来到「瞬时之幻」学术洞察助手！

我是你的微积分数理导师。在这里，我可以引导你开启极限与连续的高阶思想之旅。无论是关于正在探索的 **${currentFn.name}** 函数，还是关于：

* **割线与切线极限**：$\Delta x \to 0$ 跃迁切线的过程。
* **黎曼和与定积分**：无穷细分下的累积之美。
* **奇异点与拓扑黑洞**：如绝对值尖点或高频震荡的不连续阻滞。

你可以直接输入您想要探讨的问题，或者点击下方**【学术灵感卡片】**，我们一同抽丝剥茧。`,
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Sync state if config changes elsewhere
  useEffect(() => {
    setInputKey(config.apiKey);
    setSelectedProvider(config.provider);
    setSelectedModel(config.model);
  }, [config]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = async (textToSend?: string) => {
    const rawText = textToSend || input.trim();
    if (!rawText || isLoading) return;

    if (!config.apiKey || !config.apiKey.trim()) {
      setShowSettings(true);
      alert("⚠️ 请先在设置中输入并保存您的 API Key 才能调用大模型！");
      return;
    }

    // Clear input if sending normal text
    if (!textToSend) {
      setInput("");
    }

    const newUserMessage: Message = {
      id: `m-usr-${Date.now()}`,
      role: "user",
      content: rawText,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, newUserMessage]);
    setIsLoading(true);

    try {
      // Map message structure for general context
      const chatHistory = messages
        .filter((m) => m.id !== "welcome" && !m.id.startsWith("welcome-") && !m.id.startsWith("m-err-"))
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const systemPrompt = `你是一位享誉学术界的殿堂微积分金牌导师与数理哲学家。你擅长以无比通俗、生动形象且极具启发性与诗意美感的方式解答关于极限、无穷小量、微分学、积分学以及广义数学物理的问题。
当前系统处于“瞬时之幻”微积分互动探索实验中（The Flash of Instantaneity）。
用户正在向你提问。如果可能，你可以结合他们当前可能正在考察的数学模型（如：${currentFn ? currentFn.name + " (" + currentFn.expression + ")" : "微积分通用函数"}）来予以直观例证，带领他们深入洞察。

请遵循以下专业指导进行解答：
1. **趣味性与诗意味道**：用精妙的比喻（比如将 Δx -> 0 比作显微镜下的无限拉近，或者是量子态的退相干）来解释生硬的数学公式。
2. **严谨度与推导细节**：对于核心概念（如黎曼和收敛、奇异点振荡、导数、连续与可导的关系），保持高数学精确度与逻辑。
3. **格式排版美观**：使用清晰的标题、强调词和精美的 Markdown、Latex 公式格式来编排文本。如果是代码或公式，请用标准格式包裹，确保排版极其利于阅读，赏心悦目。
4. **互动启发**：以亦师亦友、循循善诱、热忱和蔼的语气来回答，鼓励并在回答后设计一两个巧妙、趣味性的拓展思考小问题，激励学生去验证、思考并继续拖拽互动探索。`;

      const text = await callLLM(config, systemPrompt, chatHistory, rawText);

      const newBotMessage: Message = {
        id: `m-bot-${Date.now()}`,
        role: "model",
        content: text,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, newBotMessage]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `m-err-${Date.now()}`,
          role: "model",
          content: `⚠️ **学术导师连接阻断**：${err.message}\n\n*请点击右上角 ⚙️ 确认 API-Key 输入正确、模型配置完整并已保存。*`,
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    if (confirm("确定要刷新对话、清除所有深入讨论的纪录吗？")) {
      setMessages([
        {
          id: `welcome-${Date.now()}`,
          role: "model",
          content: `### 🔮 学术对话已刷新

让我们开启新的探索之旅！。您对哪个微积分难题感兴趣？
你可以输入数学算式，或者点击下方的推荐灵感卡。`,
          timestamp: new Date(),
        },
      ]);
    }
  };

  return (
    <div className="flex flex-col h-[600px] lg:h-[650px] bg-white rounded-sm border border-[#E8E4E1] overflow-hidden shadow-xs">
      {/* Title bar */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#F2EFEF] bg-[#FDFCFB] select-none">
        <div className="flex items-center space-x-2">
          <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
          <span className="text-xs uppercase tracking-wider font-bold text-[#2C3E50] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> AI洞察助手 (AI Calculus Insights)
          </span>
        </div>
        <div className="flex items-center space-x-1.5">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`p-1.5 rounded-sm border transition-all cursor-pointer flex items-center justify-center ${
              showSettings || !config.apiKey
                ? "bg-indigo-50 border-indigo-200 text-indigo-600 animate-pulse"
                : "text-[#95A5A6] hover:text-[#2C3E50] bg-white border-[#E8E4E1] hover:bg-slate-50"
            }`}
            title="大模型 API & 规格配置"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          
          <button
            onClick={clearChat}
            className="text-[#95A5A6] hover:text-[#E74C3C] border border-[#E8E4E1] bg-white hover:bg-red-50 p-1.5 rounded-sm cursor-pointer transition-all"
            title="清除所有学术探讨历史记录"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="bg-[#FAF8F5] border-b border-[#E8E4E1] p-4.5 space-y-4 animate-fade-in relative z-20">
          <div className="flex justify-between items-center select-none">
            <h4 className="text-xs font-bold text-[#1A1A1A] tracking-wider flex items-center gap-1.5 uppercase">
              <Settings className="w-3.5 h-3.5 text-indigo-600 animate-spin-slow" />
              大模型学术配置 (Model & Key Configurations)
            </h4>
            <button
              onClick={() => setShowSettings(false)}
              className="text-[10px] bg-white border border-[#E8E4E1] hover:bg-slate-100 text-slate-500 px-2 py-0.5 rounded-sm transition-all cursor-pointer font-bold shadow-3xs"
            >
              关闭
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 col-span-full">
            {/* Step 1: Input API Key */}
            <div className="md:col-span-6 space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                🔑 步骤 1：输入 API-Key (*必填*)
              </label>
              <div className="relative">
                <input
                  type={showKeyText ? "text" : "password"}
                  value={inputKey}
                  onChange={(e) => setInputKey(e.target.value)}
                  placeholder={selectedProvider === "gemini" ? "请输入 Gemini API Key..." : "请输入 DeepSeek API Key..."}
                  className="w-full bg-white text-xs border border-[#E8E4E1] focus:border-indigo-500 focus:outline-none pl-3 pr-10 py-2 rounded-xs text-[#2C3E50] font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowKeyText(!showKeyText)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showKeyText ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              <span className="text-[9px] text-[#A0A0A0] block leading-normal select-none">
                此秘钥仅储存于当前浏览器 `localStorage` 中直接与模型联通，不经任何第三方。
              </span>
            </div>

            {/* Step 2 & 3: Select Model */}
            <div className="md:col-span-6 space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block select-none">
                🤖 步骤 2 与 3：选择并切换大模型
              </label>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProvider("gemini");
                    setSelectedModel("gemini-2.5-flash");
                  }}
                  className={`py-2 px-3 border rounded-xs text-xs font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                    selectedProvider === "gemini"
                      ? "bg-indigo-50 border-indigo-500 text-indigo-700 shadow-3xs"
                      : "bg-white border-[#E8E4E1] text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <span className="text-sm">💎</span>
                  <span>Gemini 2.5 Flash</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedProvider("deepseek");
                    setSelectedModel("deepseek-v4-pro");
                  }}
                  className={`py-2 px-3 border rounded-xs text-xs font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                    selectedProvider === "deepseek"
                      ? "bg-indigo-50 border-indigo-500 text-indigo-700 shadow-3xs"
                      : "bg-white border-[#E8E4E1] text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <span className="text-sm">🐳</span>
                  <span>DeepSeek-V4-Pro</span>
                </button>
              </div>
              <div className="text-[8.5px] font-mono text-slate-400 select-none">
                {selectedProvider === "gemini" 
                  ? "⚡ 采用 Google Gemini 官方直连模型" 
                  : "🧠 采用 DeepSeek-V4-Pro 深度旗舰大模型"}
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-dashed border-slate-200">
            <button
              onClick={() => {
                if (!inputKey.trim()) {
                  alert("⚠️ 请输入您的 API Key 之后再点击确认保存！");
                  return;
                }
                const newConfig: LLMConfig = {
                  apiKey: inputKey.trim(),
                  provider: selectedProvider,
                  model: selectedModel,
                };
                saveLLMConfig(newConfig);
                setConfig(newConfig);
                setShowSettings(false);
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-xs flex items-center gap-1.5 transition-all shadow-2xs active:scale-97 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>保存 API Key 并应用配置</span>
            </button>
          </div>
        </div>
      )}

      {/* Main chat body split in panels */}
      <div className="flex h-full min-h-0 bg-[#FBF9F7] relative">
        {/* Overlay Blocker if Key is missing */}
        {!config.apiKey && (
          <div className="absolute inset-0 bg-[#FBF9F7]/95 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-10 select-none animate-fade-in">
            <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-500 mb-4 shadow-3xs border border-indigo-100 animate-pulse">
              <Bot className="w-8 h-8" />
            </div>
            <h3 className="text-sm font-bold text-slate-800 tracking-wide">💡 AI 洞察助手：静候大模型配置中</h3>
            <p className="text-[11px] text-slate-500 max-w-sm mt-1.5 leading-relaxed">
              本实验室支持 GitHub Pages 纯浏览器客户端静态化部署。由于没有内置后端云服务，<strong>如果您希望在 GitHub Pages 上使用此功能，必须由您提供大模型 API Key 才能调用 AI 导师模块</strong>。
            </p>
            <div className="mt-4 p-4 bg-white border border-[#E8E4E1] rounded-sm text-left max-w-sm space-y-3">
              <div className="text-[10.5px] leading-relaxed text-slate-600 font-serif">
                请点击右上角的 <strong>⚙️ 齿轮设置</strong> 按钮，输入您的 Gemini 或 DeepSeek API Key，并选择 <strong>Gemini Flash</strong> 或 <strong>DeepSeek R1</strong> 完成配置。
              </div>
              <button
                onClick={() => setShowSettings(true)}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 rounded-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-98"
              >
                <Settings className="w-3.5 h-3.5 animate-spin-slow" />
                <span>立即配置模型与 Keys</span>
              </button>
            </div>
          </div>
        )}
        {/* Left Suggestions Side panel (hidden on small devices) */}
        <div className="hidden md:flex md:w-[220px] bg-white border-r border-[#E8E4E1] flex-col p-4 space-y-3 shrink-0">
          <div className="text-[10px] uppercase tracking-widest font-bold text-[#A0A0A0] flex items-center gap-1 select-none">
            <HelpCircle className="w-3.5 h-3.5" /> 学术灵感卡片
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {QUICK_QUESTIONS.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(q.text)}
                disabled={isLoading}
                className="w-full text-left bg-[#FDFCFB] hover:bg-slate-50 border border-[#E8E4E1] hover:border-slate-300 p-2 text-[10.5px] rounded-xs text-[#2C3E50] cursor-pointer transition-all leading-normal group block hover:translate-x-1 disabled:opacity-50 disabled:cursor-wait"
              >
                <div className="font-bold text-xs mb-0.5 group-hover:text-indigo-600 transition-colors">
                  {q.icon} 卡片 {idx + 1}
                </div>
                <div className="text-[#555] line-clamp-3">{q.text}</div>
              </button>
            ))}
          </div>
          <div className="border-t border-[#F2EFEF] pt-2 text-[9px] text-[#A0A0A0] leading-normal select-none">
            💡 当前聚焦模型：
            <div className="font-bold text-[#2C3E50] mt-0.5 truncate max-w-full italic">
              {currentFn.id === "custom" ? "自定义函数" : currentFn.name}
            </div>
          </div>
        </div>

        {/* Right dialogue main logs */}
        <div className="flex-1 flex flex-col h-full min-h-0">
          <div className="flex-1 overflow-y-auto p-4 md:p-5 space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex max-w-[85%] ${
                  m.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
                } items-start space-x-2`}
              >
                {/* Avatar */}
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 shadow-3xs ${
                    m.role === "user"
                      ? "bg-indigo-100 border border-indigo-200 text-indigo-700 ml-2"
                      : "bg-[#2C3E50] text-[#E67E22] mr-2"
                  }`}
                >
                  {m.role === "user" ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5 text-white" />}
                </div>

                {/* Message bubble */}
                <div
                  className={`p-3.5 rounded-sm shadow-3xs border leading-relaxed ${
                    m.role === "user"
                      ? "bg-indigo-600 border-indigo-500 text-white"
                      : "bg-white border-[#E8E4E1] text-[#2C3E50]"
                  }`}
                >
                  {/* Correctly wrap react-markdown in a class container to format it cleanly */}
                  <div className={`text-xs select-text ${m.role === "user" ? "markdown-body-user" : "markdown-body"}`}>
                    <MarkdownWithLatex>{m.content}</MarkdownWithLatex>
                  </div>
                  <div
                    className={`text-[8px] font-mono mt-1 ${
                      m.role === "user" ? "text-indigo-200 text-right" : "text-[#95A5A6]"
                    }`}
                  >
                    {m.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}

            {/* Waiting loader indicator */}
            {isLoading && (
              <div className="flex items-start space-x-2 mr-auto max-w-[80%] animate-pulse">
                <div className="w-7 h-7 rounded-full bg-[#2C3E50] flex items-center justify-center shrink-0 shadow-3xs text-white">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#E67E22]" />
                </div>
                <div className="p-3.5 rounded-sm bg-white border border-[#E8E4E1] text-xs text-[#707070] flex items-center gap-2">
                  <div className="flex space-x-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                  <span className="font-serif italic text-[11px] text-[#A0A0A0]">数理导师正在思索极小尺度下的极限变化...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick-fire bubble grid on mobile (shown ONLY on small screens when we have no side column) */}
          <div className="md:hidden px-3 py-1.5 bg-[#FAF8F5] border-t border-[#F2EFEF] flex gap-1.5 overflow-x-auto select-none shrink-0 scrollbar-none">
            {QUICK_QUESTIONS.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(q.text)}
                disabled={isLoading}
                className="bg-white border border-[#E8E4E1] whitespace-nowrap px-2.5 py-1 text-[10px] rounded-full text-slate-700 font-bold active:bg-slate-50 cursor-pointer flex items-center gap-1 shrink-0 disabled:opacity-45"
              >
                <span>{q.icon}</span>
                <span>卡片 {idx + 1}</span>
              </button>
            ))}
          </div>

          {/* Chat input box */}
          <div className="p-3 border-t border-[#E8E4E1] bg-white flex items-center space-x-2 shrink-0">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSend();
              }}
              disabled={isLoading}
              placeholder="请输入您对微积分求和极限、微分或奇异方程想询问的具体学术难题..."
              className="flex-1 bg-[#F9F8F7] focus:bg-white text-xs border border-[#E8E4E1] focus:border-indigo-500 focus:outline-none px-3.5 py-2 rounded-xs text-[#2C3E50] disabled:opacity-60 disabled:cursor-wait transition-colors leading-normal"
            />
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || isLoading}
              className={`p-2 rounded-xs border transition-all flex items-center justify-center cursor-pointer active:scale-95 ${
                input.trim() && !isLoading
                  ? "bg-indigo-600 text-white border-indigo-600 hover:bg-indigo-700"
                  : "bg-[#FAF8F6] text-slate-400 border-[#E8E4E1] cursor-not-allowed"
              }`}
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
