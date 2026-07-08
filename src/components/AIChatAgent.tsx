import React, { useState, useRef, useEffect } from "react";
import { apiFetch } from "../lib/api";
import { MessageSquare, Send, X, Bot, Sparkles, RefreshCcw, FileText, CheckCircle, ChevronDown, ChevronUp } from "lucide-react";
import { User } from "../types";

interface AIChatAgentProps {
  currentUser: User;
  onRefreshData: () => void;
}

interface ChatMessage {
  sender: "user" | "ai";
  text: string;
  timestamp: Date;
  actionPayload?: any;
}

export default function AIChatAgent({ currentUser, onRefreshData }: AIChatAgentProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: "ai",
      text: `Hello ${currentUser.name}! I am your **InventoryAI Intelligent ERP Copilot**. 

I have live direct access to real-time physical stock levels, profit velocity, pending deliveries, and supplier rankings. 

Try asking me:
* "Which products need restocking?"
* "What is today's total revenue and profit?"
* "Generate a purchase order for dell monitors."
* "Predict next week's demand."`,
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || loading) return;

    const userMsg = inputText.trim();
    setInputText("");
    setMessages(prev => [...prev, { sender: "user", text: userMsg, timestamp: new Date() }]);
    setLoading(true);

    try {
      const response = await apiFetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg, userId: currentUser.id })
      });

      const data = await response.json();
      if (data.content) {
        setMessages(prev => [
          ...prev,
          {
            sender: "ai",
            text: data.content,
            timestamp: new Date(),
            actionPayload: data.actionTriggered
          }
        ]);

        // If Gemini triggered a Purchase Order action automatically, refresh our main views!
        if (data.actionTriggered) {
          onRefreshData();
        }
      }
    } catch (err) {
      console.error(err);
      setMessages(prev => [
        ...prev,
        {
          sender: "ai",
          text: "⚠️ Sorry, I encountered an issue establishing an uplink to the Gemini model. Please check your system context.",
          timestamp: new Date()
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Inline dynamic markdown renderer
  const renderMarkdown = (text: string) => {
    if (!text) return null;
    return text.split("\n").map((line, idx) => {
      // Bold highlights
      let processedLine = line;
      const boldRegex = /\*\*(.*?)\*\*/g;
      const boldMatches = processedLine.match(boldRegex);
      if (boldMatches) {
        boldMatches.forEach(match => {
          const rawText = match.replace(/\*\*/g, "");
          processedLine = processedLine.replace(match, `<b class="font-bold text-teal-400 font-sans">${rawText}</b>`);
        });
      }

      // Italic highlights
      const italicRegex = /\*(.*?)\*/g;
      const italicMatches = processedLine.match(italicRegex);
      if (italicMatches) {
        italicMatches.forEach(match => {
          const rawText = match.replace(/\*/g, "");
          processedLine = processedLine.replace(match, `<em class="italic text-slate-300 font-sans">${rawText}</em>`);
        });
      }

      if (line.startsWith("* ") || line.startsWith("- ")) {
        return (
          <li key={idx} className="ml-4 list-disc py-0.5 text-xs text-slate-300 leading-relaxed" dangerouslySetInnerHTML={{ __html: processedLine.substring(2) }} />
        );
      }
      if (line.startsWith("### ")) {
        return (
          <h4 key={idx} className="text-xs font-display font-bold text-teal-400 mt-2 mb-1" dangerouslySetInnerHTML={{ __html: processedLine.replace("### ", "") }} />
        );
      }
      if (line.trim() === "") {
        return <div key={idx} className="h-1.5"></div>;
      }
      return (
        <p key={idx} className="text-xs text-slate-300 leading-relaxed mb-1" dangerouslySetInnerHTML={{ __html: processedLine }} />
      );
    });
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 font-sans text-left" id="ai-chat-agent">
      {/* Collapsed Launcher Bubble */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center space-x-2 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs px-4 py-3 rounded-full shadow-2xl transition-all hover:scale-105 active:scale-95 duration-150 shadow-teal-500/20"
          id="btn-chat-launcher"
        >
          <Bot className="w-5 h-5 text-slate-950" />
          <span className="font-display tracking-tight pr-1">Ask InventoryAI Copilot</span>
          <span className="flex h-2 w-2 relative shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-slate-950 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-slate-950"></span>
          </span>
        </button>
      )}

      {/* Expanded Side Drawer Panel */}
      {isOpen && (
        <div className="w-96 h-[500px] bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-200" id="chat-agent-panel">
          {/* Header */}
          <div className="p-4 border-b border-slate-800 bg-slate-950/40 flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg bg-teal-500 flex items-center justify-center">
                <Bot className="w-4 h-4 text-slate-950" />
              </div>
              <div>
                <h3 className="text-xs font-display font-bold text-white tracking-wide">InventoryAI Copilot</h3>
                <span className="text-[9px] text-teal-400 font-mono tracking-widest uppercase">Embedded AI Advisor</span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-500 hover:text-slate-300"
              title="Minimize chat window"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages Scroll Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 scroll-smooth bg-slate-950/25" ref={scrollRef}>
            {messages.map((msg, index) => {
              const isUser = msg.sender === "user";
              return (
                <div key={index} className={`flex ${isUser ? "justify-end" : "justify-start"} space-y-1`}>
                  <div className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs ${
                    isUser
                      ? "bg-slate-800 text-slate-100 border border-slate-700/50"
                      : "bg-slate-900/90 text-slate-300 border border-slate-850"
                  }`}>
                    {/* Message Sender Icon */}
                    {!isUser && (
                      <div className="flex items-center space-x-1 mb-1.5 border-b border-slate-800/80 pb-1">
                        <Sparkles className="w-3 h-3 text-teal-400" />
                        <span className="text-[9px] font-mono tracking-wider text-slate-400 uppercase font-bold">Intelligent Core</span>
                      </div>
                    )}

                    {/* Text block */}
                    <div className="space-y-1">
                      {isUser ? <p className="leading-relaxed select-text font-medium">{msg.text}</p> : renderMarkdown(msg.text)}
                    </div>

                    {/* Render automated Purchase Order action box if available */}
                    {msg.actionPayload && (
                      <div className="mt-3 p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg space-y-1.5">
                        <div className="flex items-center space-x-1.5 text-emerald-400 font-semibold text-[10px] font-mono uppercase tracking-wider">
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>AI Action Executed</span>
                        </div>
                        <p className="text-[10px] text-slate-300 leading-snug">
                          Successfully triggered restocking draft **{msg.actionPayload.poNumber}** with supplier **{msg.actionPayload.supplierName}** for total procurement value of **${msg.actionPayload.totalAmount.toLocaleString()}**.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Waiting Spinner */}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-slate-900 text-slate-300 border border-slate-850 rounded-xl px-3.5 py-2 text-xs flex items-center space-x-2 font-mono">
                  <div className="w-3.5 h-3.5 border-2 border-teal-400 border-t-transparent rounded-full animate-spin"></div>
                  <span>AI is thinking...</span>
                </div>
              </div>
            )}
          </div>

          {/* Form input field - Static Footer */}
          <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-800 bg-slate-950/40 shrink-0 flex items-center space-x-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask me: 'Which products are out of stock?'"
              className="flex-1 bg-slate-900 border border-slate-800 focus:border-teal-500 text-xs text-slate-100 rounded-lg px-3 py-2 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="p-2 bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 rounded-lg shadow-lg shadow-teal-500/10 transition-all shrink-0"
              title="Submit message"
            >
              <Send className="w-4 h-4 text-slate-950 stroke-[2.5]" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
