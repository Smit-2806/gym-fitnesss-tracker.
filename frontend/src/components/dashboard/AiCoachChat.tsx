import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bot,
  Send,
  X,
  Sparkles,
  ChevronDown,
  User,
  Loader2,
  RefreshCw,
  Zap,
} from "lucide-react";
import { fetchAvailableModels, sendChatMessage, ModelOption } from "@/lib/api";
import { ShinyButton } from "@/components/ui21/ShinyButton";

interface Message {
  role: "user" | "assistant";
  content: string;
  model?: string;
}

export function AiCoachChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState<string>("tllm/gemini_2_5_pro");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "👋 Hey Athlete! I'm your Behavioral Mindset & Accountability Coach. Pick any model from OmniRoute and let's break through your morning workout friction!",
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: models = [] } = useQuery({
    queryKey: ["availableModels"],
    queryFn: fetchAvailableModels,
    staleTime: 1000 * 60 * 5,
  });

  useEffect(() => {
    if (models.length > 0 && !models.some((m) => m.id === selectedModel)) {
      setSelectedModel(models[0].id);
    }
  }, [models, selectedModel]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || input;
    if (!text.trim() || sending) return;

    const userMsg: Message = { role: "user", content: text.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setSending(true);

    try {
      const response = await sendChatMessage({
        model: selectedModel,
        messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: response.reply,
          model: response.model,
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `⚠️ Failed to get response: ${err.message || "Please verify your OmniRoute configuration."}`,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const quickPrompts = [
    "How do I beat 6 AM bed gravity?",
    "Review my workout habit psychology",
    "Should I activate Recovery Mode?",
  ];

  return (
    <>
      {/* Floating Action Button */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-primary to-accent text-primary-foreground shadow-lg shadow-primary/30 transition-transform duration-200 hover:scale-105 active:scale-95 cursor-pointer border border-primary/50 group"
        aria-label="Open Multi-Model AI Coach"
      >
        <span className="relative">
          <Bot size={26} strokeWidth={2.2} className="transition-transform group-hover:rotate-12" />
          <span className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
          </span>
        </span>
      </button>

      {/* Chat Drawer / Window */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 flex h-[560px] w-[92vw] max-w-[420px] flex-col overflow-hidden rounded-3xl border border-border/80 bg-background/95 shadow-2xl backdrop-blur-2xl animate-in slide-in-from-bottom-5 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border/60 bg-secondary/40 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/20 text-primary border border-primary/30">
                <Sparkles size={16} />
              </span>
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                  AI Mindset Coach
                  <span className="rounded-full bg-accent/20 border border-accent/40 px-1.5 py-0.2 text-[9px] font-semibold text-accent uppercase">
                    OmniRoute
                  </span>
                </h3>
                <p className="text-[10px] text-muted-foreground">Multi-Model Behavioral Intelligence</p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label="Close Chat"
            >
              <X size={15} />
            </button>
          </div>

          {/* Model Selector Bar */}
          <div className="flex items-center justify-between border-b border-border/40 bg-secondary/20 px-4 py-2 text-xs">
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <Zap size={12} className="text-primary" /> Model:
            </span>
            <div className="relative flex-1 max-w-[260px] ml-2">
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full appearance-none rounded-lg border border-border/60 bg-secondary/80 px-2.5 py-1 text-xs font-mono font-medium text-foreground focus:border-primary focus:outline-none cursor-pointer pr-6 truncate"
              >
                {models.length > 0 ? (
                  models.map((m) => (
                    <option key={m.id} value={m.id} className="bg-background text-foreground">
                      {m.name || m.id}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="tllm/gemini_2_5_pro">Gemini 2.5 Pro (OmniRoute)</option>
                    <option value="tllm/GPT_4o">GPT-4o (OmniRoute)</option>
                    <option value="tllm/CLAUDE_4_6_SONNET">Claude 4.6 Sonnet (OmniRoute)</option>
                    <option value="tllm/deepseek_v4">DeepSeek V4 (OmniRoute)</option>
                    <option value="tllm/openrouter_deepseek_r1">DeepSeek R1 (OmniRoute)</option>
                  </>
                )}
              </select>
              <ChevronDown
                size={12}
                className="pointer-events-none absolute right-2 top-2 text-muted-foreground"
              />
            </div>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-2.5 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "assistant" && (
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-primary/20 text-primary border border-primary/30 mt-0.5">
                    <Bot size={14} />
                  </span>
                )}
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground font-medium rounded-tr-sm"
                      : "bg-secondary/70 border border-border/60 text-foreground rounded-tl-sm"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  {msg.model && (
                    <p className="mt-1.5 text-[9px] opacity-60 font-mono">via {msg.model}</p>
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground italic pl-9">
                <Loader2 size={13} className="animate-spin text-primary" />
                Thinking with {selectedModel}...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts */}
          {messages.length <= 2 && (
            <div className="flex gap-1.5 overflow-x-auto px-3 py-1.5 bg-secondary/10 border-t border-border/30 no-scrollbar">
              {quickPrompts.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(q)}
                  className="shrink-0 rounded-full border border-border bg-secondary/50 px-2.5 py-1 text-[10px] text-muted-foreground hover:text-foreground hover:border-primary/50 transition cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 border-t border-border/60 bg-secondary/30 p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything about habits, fatigue..."
              className="flex-1 rounded-xl border border-input bg-secondary/60 px-3.5 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              disabled={sending}
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground transition hover:opacity-90 disabled:opacity-40 cursor-pointer"
              aria-label="Send message"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
