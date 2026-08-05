export interface LLMConfig {
  apiKey: string;
  provider: "gemini" | "deepseek";
  model: "gemini-2.5-flash" | "deepseek-v4-pro";
}

export function getLLMConfig(): LLMConfig {
  const saved = localStorage.getItem("calculus_lab_llm_config");
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      // Validate structure and defaults
      if (parsed && typeof parsed === "object") {
        let model = parsed.model || "gemini-2.5-flash";
        if (model === "deepseek-reasoner") {
          model = "deepseek-v4-pro";
        }
        return {
          apiKey: parsed.apiKey || "",
          provider: parsed.provider === "deepseek" ? "deepseek" : "gemini",
          model: model as "gemini-2.5-flash" | "deepseek-v4-pro",
        };
      }
    } catch (e) {
      console.warn("读取 LLM 存储配置异常", e);
    }
  }
  return {
    apiKey: "",
    provider: "gemini",
    model: "gemini-2.5-flash",
  };
}

export function saveLLMConfig(config: LLMConfig) {
  localStorage.setItem("calculus_lab_llm_config", JSON.stringify(config));
}

export async function callLLM(
  config: LLMConfig,
  systemPrompt: string,
  history: { role: "user" | "model"; content: string }[],
  prompt: string
): Promise<string> {
  if (!config.apiKey || !config.apiKey.trim()) {
    throw new Error("检测到 API Key 为空！请先点击右上角 ⚙️ 齿轮图标进行模型配置并保存您的 API Key。");
  }

  const cleanKey = config.apiKey.trim();

  if (config.provider === "gemini") {
    // Format history and current prompt for Gemini
    const contents: any[] = [];
    history.forEach((h) => {
      contents.push({
        role: h.role === "user" ? "user" : "model",
        parts: [{ text: h.content }],
      });
    });
    contents.push({
      role: "user",
      parts: [{ text: prompt }],
    });

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.model}:generateContent?key=${cleanKey}`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents,
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
      }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      const errMsg = errData?.error?.message || `HTTP 错误 ${response.status}`;
      throw new Error(`Gemini 接口请求异常: ${errMsg}`);
    }

    const resJson = await response.json();
    const text = resJson?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error("Gemini 获取到的响应文本为空，请检查配额或更换模型。");
    }
    return text;
  } else {
    // DeepSeek-V4-Pro
    const messages: any[] = [
      { role: "system", content: systemPrompt }
    ];
    history.forEach((h) => {
      messages.push({
        role: h.role === "user" ? "user" : "assistant",
        content: h.content,
      });
    });
    messages.push({
      role: "user",
      content: prompt,
    });

    // Call DeepSeek API (using chat completions standard endpoint)
    const response = await fetch("https://api.deepseek.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${cleanKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        stream: false,
      }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      const errMsg = errData?.error?.message || `HTTP 错误 ${response.status}`;
      throw new Error(`DeepSeek 接口请求异常: ${errMsg}`);
    }

    const resJson = await response.json();
    const text = resJson?.choices?.[0]?.message?.content;
    if (!text) {
      throw new Error("DeepSeek-V4-Pro 获取到的响应文本为空。");
    }
    return text;
  }
}
