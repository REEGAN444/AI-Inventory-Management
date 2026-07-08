import { useState, useEffect } from "react";
import { apiFetch } from "../lib/api";
import { Supplier, Product, User } from "../types";
import {
  TrendingUp,
  Mail,
  Send,
  Copy,
  CheckCircle,
  Sparkles,
  RefreshCcw,
  AlertTriangle,
  Award,
  ArrowRight,
  Brain,
  Cpu,
  Terminal,
  Play,
  Check,
  Loader2,
  ShieldCheck,
  Activity
} from "lucide-react";

interface AIAdvisorProps {
  suppliers: Supplier[];
  products: Product[];
  currentUser: User;
  onRefreshData?: () => void;
}

export default function AIAdvisor({
  suppliers,
  products,
  currentUser,
  onRefreshData
}: AIAdvisorProps) {
  // Navigation
  const [activeTab, setActiveTab] = useState<"bi" | "agent">("agent");

  // Email states
  const [selectedSupplierId, setSelectedSupplierId] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [emailTemplate, setEmailTemplate] = useState("Quote Request");
  const [emailReason, setEmailReason] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [generatedEmail, setGeneratedEmail] = useState("");
  const [copied, setCopied] = useState(false);

  // BI state
  const [biReport, setBiReport] = useState("");
  const [loadingBi, setLoadingBi] = useState(false);

  // Agentic Hub state
  const [agentRunning, setAgentRunning] = useState(false);
  const [agentStatus, setAgentStatus] = useState<"idle" | "analyzing" | "indexing" | "planning" | "executing" | "finished">("idle");
  const [agentResult, setAgentResult] = useState<{
    engine: string;
    reasoningSteps: string[];
    actionsPlanned: Array<{
      type: "CREATE_PO" | "ADJUST_PRICE" | "SEND_EMAIL";
      productId?: string;
      quantity?: number;
      supplierId?: string;
      newPrice?: number;
      emailSubject?: string;
      emailBody?: string;
      explanation: string;
    }>;
  } | null>(null);
  const [executionStatus, setExecutionStatus] = useState<{ [key: number]: "pending" | "executing" | "success" | "failed" }>({});
  const [autopilotMode, setAutopilotMode] = useState(true);

  const fetchBIReport = async () => {
    setLoadingBi(true);
    try {
      const response = await apiFetch("/api/ai/bi");
      const data = await response.json();
      if (data.report) {
        setBiReport(data.report);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingBi(false);
    }
  };

  useEffect(() => {
    fetchBIReport();
  }, []);

  const handleGenerateEmail = async () => {
    if (!selectedSupplierId) {
      alert("Please choose a target Supplier.");
      return;
    }
    const supplier = suppliers.find(s => s.id === selectedSupplierId);
    const product = products.find(p => p.id === selectedProductId);

    setIsGenerating(true);
    try {
      const response = await apiFetch("/api/ai/generate-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: emailTemplate,
          recipientName: supplier ? supplier.contactName : "Representative",
          productName: product ? product.name : "assorted products",
          details: emailReason || "General inquiry regarding replenishment timeline and pricing quotes."
        })
      });

      const data = await response.json();
      if (data.email) {
        setGeneratedEmail(data.email);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSendEmail = () => {
    setIsSending(true);
    setTimeout(() => {
      setIsSending(false);
      alert("Simulated Dispatch: AI email successfully queued in corporate SMTP server!");
      setGeneratedEmail("");
      setEmailReason("");
    }, 1200);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedEmail);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Agent Operations Assess Loop
  const runAgenticAssessment = async () => {
    setAgentRunning(true);
    setAgentStatus("analyzing");
    setAgentResult(null);
    setExecutionStatus({});

    // Beautiful step progression simulation in terminal feed
    const steps: Array<typeof agentStatus> = ["analyzing", "indexing", "planning"];
    for (const step of steps) {
      setAgentStatus(step);
      await new Promise(r => setTimeout(r, 650));
    }

    try {
      const response = await apiFetch("/api/ai/agentic-run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUser.id,
          execute: autopilotMode
        })
      });
      const data = await response.json();
      if (data.success) {
        setAgentResult({
          engine: data.engineUsed || "Dynamic AI Agent Core",
          reasoningSteps: data.reasoningSteps || [],
          actionsPlanned: data.actionsPlanned || []
        });

        if (autopilotMode && data.actionsPlanned) {
          setAgentStatus("executing");
          const execStates: typeof executionStatus = {};
          for (let idx = 0; idx < data.actionsPlanned.length; idx++) {
            execStates[idx] = "executing";
            setExecutionStatus({ ...execStates });
            await new Promise(r => setTimeout(r, 900));
            execStates[idx] = "success";
            setExecutionStatus({ ...execStates });
          }
          if (onRefreshData) onRefreshData();
        }
        setAgentStatus("finished");
      } else {
        alert("Agent Assessment Failed: " + data.message);
        setAgentStatus("idle");
      }
    } catch (err) {
      console.error(err);
      setAgentStatus("idle");
    } finally {
      setAgentRunning(false);
    }
  };

  // Run a single action manually
  const executeSingleAction = async (actionIndex: number) => {
    if (!agentResult || !agentResult.actionsPlanned) return;
    const action = agentResult.actionsPlanned[actionIndex];

    setExecutionStatus(prev => ({ ...prev, [actionIndex]: "executing" }));
    await new Promise(r => setTimeout(r, 1000));

    try {
      let endpoint = "";
      let method = "POST";
      let body: any = {};

      if (action.type === "CREATE_PO") {
        endpoint = "/api/purchases";
        const product = products.find(p => p.id === action.productId);
        const supplier = suppliers.find(s => s.id === action.supplierId) || suppliers[0];
        if (product && supplier) {
          body = {
            po: {
              supplierId: supplier.id,
              supplierName: supplier.name,
              items: [{ productId: product.id, productName: product.name, sku: product.sku, cost: product.cost, quantity: action.quantity, total: product.cost * (action.quantity || 1) }],
              totalAmount: product.cost * (action.quantity || 1),
              status: "Draft",
              expectedDeliveryDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
              notes: action.explanation
            },
            userId: currentUser.id
          };
        }
      } else if (action.type === "ADJUST_PRICE") {
        endpoint = `/api/products/${action.productId}`;
        method = "PUT";
        body = {
          updates: { price: Number(action.newPrice) },
          userId: currentUser.id
        };
      } else if (action.type === "SEND_EMAIL") {
        endpoint = "/api/emails/test";
        body = {
          recipient: "orders@" + suppliers[0].name.toLowerCase().replace(/[^a-z0-9]/g, "") + ".com",
          message: action.emailBody || action.explanation,
          userId: currentUser.id
        };
      }

      if (endpoint) {
        const response = await apiFetch(endpoint, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        });
        const resData = await response.json();
        if (resData.success) {
          setExecutionStatus(prev => ({ ...prev, [actionIndex]: "success" }));
          if (onRefreshData) onRefreshData();
        } else {
          setExecutionStatus(prev => ({ ...prev, [actionIndex]: "failed" }));
          alert("Action deployment failed: " + resData.message);
        }
      } else {
        setExecutionStatus(prev => ({ ...prev, [actionIndex]: "success" }));
      }
    } catch (err) {
      console.error(err);
      setExecutionStatus(prev => ({ ...prev, [actionIndex]: "failed" }));
    }
  };

  // Simple Markdown Parser
  const parseMarkdown = (text: string) => {
    if (!text) return null;
    return text.split("\n").map((line, index) => {
      let processedLine = line;

      // Bold highlights
      const boldRegex = /\*\*(.*?)\*\"/g;
      const boldMatches = processedLine.match(boldRegex);
      if (boldMatches) {
        boldMatches.forEach(match => {
          const rawText = match.replace(/\*\*/g, "");
          processedLine = processedLine.replace(match, `<strong class="font-bold text-teal-400 font-sans">${rawText}</strong>`);
        });
      }

      const trimmedLine = line.trim();
      if (trimmedLine.startsWith("### ")) {
        const content = processedLine.replace("### ", "");
        return <h4 key={index} className="text-sm font-display font-bold text-teal-400 mt-4 mb-2" dangerouslySetInnerHTML={{ __html: content }} />;
      }
      if (trimmedLine.startsWith("#### ")) {
        const content = processedLine.replace("#### ", "");
        return <h5 key={index} className="text-xs font-semibold text-slate-100 mt-3 mb-1.5" dangerouslySetInnerHTML={{ __html: content }} />;
      }
      if (trimmedLine.startsWith("* ") || trimmedLine.startsWith("- ")) {
        let cleanHTML = processedLine.trim();
        if (cleanHTML.startsWith("* ")) cleanHTML = cleanHTML.substring(2);
        else if (cleanHTML.startsWith("- ")) cleanHTML = cleanHTML.substring(2);
        return <li key={index} className="text-xs text-slate-300 ml-4 list-disc py-0.5 leading-relaxed" dangerouslySetInnerHTML={{ __html: cleanHTML }} />;
      }
      if (trimmedLine === "") {
        return <div key={index} className="h-1.5"></div>;
      }
      return <p key={index} className="text-xs text-slate-300 leading-relaxed mb-1" dangerouslySetInnerHTML={{ __html: processedLine }} />;
    });
  };

  return (
    <div className="space-y-6" id="ai-advisor-workspace">
      {/* Top Banner & Tab Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-slate-800 pb-4 gap-4">
        <div>
          <h2 className="text-lg font-bold font-display text-white flex items-center gap-2">
            <Cpu className="w-5 h-5 text-teal-400 animate-pulse" />
            AI Advisor Agentic Operations
          </h2>
          <p className="text-xs text-slate-400">
            Monitor real-time inventory health indices, run reasoning assessments, and trigger automated replenishment.
          </p>
        </div>

        {/* Unified Tab Switcher */}
        <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800 self-start md:self-auto">
          <button
            onClick={() => setActiveTab("agent")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === "agent"
                ? "bg-teal-500 text-slate-950 font-bold shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            Agent Autopilot Control
          </button>
          <button
            onClick={() => setActiveTab("bi")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === "bi"
                ? "bg-teal-500 text-slate-950 font-bold shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            Executive BI & Email Composer
          </button>
        </div>
      </div>

      {/* TAB CONTENT 1: AGENT AUTOPILOT CONTROL */}
      {activeTab === "agent" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
          {/* Left panel: Terminal & Agent Controller */}
          <div className="lg:col-span-5 space-y-4">
            <div className="glass-card rounded-xl p-5 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-teal-400" />
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200">
                    Operations Console
                  </span>
                </div>
                {/* Active engine status */}
                <span className="text-[10px] font-mono bg-teal-500/10 border border-teal-500/20 text-teal-400 px-2 py-0.5 rounded font-bold uppercase">
                  {agentResult ? agentResult.engine : "Groq/Gemini Core Ready"}
                </span>
              </div>

              {/* Autopilot toggle */}
              <div className="p-3 bg-slate-950/60 rounded-lg border border-slate-900 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold text-slate-200 block">Autonomous Autopilot Mode</span>
                  <span className="text-[10px] text-slate-500">Auto-execute reasoning outputs into real database records.</span>
                </div>
                <button
                  onClick={() => setAutopilotMode(!autopilotMode)}
                  className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 ${
                    autopilotMode ? "bg-teal-500" : "bg-slate-800"
                  }`}
                >
                  <div
                    className={`bg-slate-950 w-4 h-4 rounded-full shadow-md transform duration-200 ${
                      autopilotMode ? "translate-x-6" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Action Buttons */}
              <button
                onClick={runAgenticAssessment}
                disabled={agentRunning}
                className="w-full py-3 bg-teal-500 hover:bg-teal-400 text-slate-950 font-extrabold text-xs rounded-lg shadow-lg flex items-center justify-center gap-2 transition-all disabled:opacity-40"
              >
                {agentRunning ? (
                  <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                ) : (
                  <Play className="w-4 h-4 fill-current text-slate-950" />
                )}
                <span>{agentRunning ? "Running Multi-Step Sweep..." : "Activate Agentic Assessment Loop"}</span>
              </button>

              {/* Interactive terminal readout log */}
              <div className="bg-black/90 rounded-lg p-3 border border-slate-900 font-mono text-[10px] space-y-1.5 h-48 overflow-y-auto">
                <div className="text-slate-500 flex items-center justify-between">
                  <span>SYSTEM FEED LOGGER</span>
                  <span className="animate-ping w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                </div>
                <div className="text-teal-400/90">[info] Initialize Agent session context...</div>
                {agentStatus !== "idle" && (
                  <>
                    <div className="text-slate-400">[proc] Scanning database stock indexes...</div>
                    {(agentStatus === "indexing" || agentStatus === "planning" || agentStatus === "executing" || agentStatus === "finished") && (
                      <div className="text-slate-400">[proc] Fetching supplier rating registries & safety thresholds...</div>
                    )}
                    {(agentStatus === "planning" || agentStatus === "executing" || agentStatus === "finished") && (
                      <div className="text-slate-400">[proc] Constructing operations optimize matrix...</div>
                    )}
                    {(agentStatus === "executing" || agentStatus === "finished") && (
                      <div className="text-amber-400">[exec] Executing planned actions directly into ERP ledgers...</div>
                    )}
                    {agentStatus === "finished" && (
                      <div className="text-emerald-400 font-bold">[success] Optimization complete! System is balanced.</div>
                    )}
                  </>
                )}
                <div className="text-slate-600">
                  {agentRunning ? "_ thinking..." : "Ready to sweep."}
                </div>
              </div>
            </div>
          </div>

          {/* Right panel: Agent Decisions & Actions */}
          <div className="lg:col-span-7 space-y-4">
            {/* Thinking / Reasoning steps card */}
            {agentResult && (
              <div className="glass-card rounded-xl p-5 border border-slate-800 space-y-3">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-teal-400 flex items-center gap-1.5">
                  <Brain className="w-4 h-4 text-teal-400" />
                  Agentic Cognitive Chain of Thought
                </h3>
                <div className="space-y-2 pl-2 border-l border-teal-500/20">
                  {agentResult.reasoningSteps.map((step, idx) => (
                    <div key={idx} className="text-xs text-slate-300 leading-relaxed flex items-start gap-2">
                      <span className="text-teal-500 font-mono text-[10px] mt-0.5">[{idx + 1}]</span>
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions list */}
            <div className="glass-card rounded-xl p-5 border border-slate-800 space-y-4">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-teal-400 animate-pulse" />
                Planned Actions & Ledger Commitments
              </h3>

              {!agentResult && !agentRunning && (
                <div className="py-16 text-center space-y-2">
                  <AlertTriangle className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-xs text-slate-500 font-mono">Operations assessment has not been executed.</p>
                  <p className="text-[10px] text-slate-600 max-w-xs mx-auto">
                    Click "Activate Agentic Assessment Loop" to evaluate supply chains and optimize catalog prices.
                  </p>
                </div>
              )}

              {agentRunning && !agentResult && (
                <div className="py-16 text-center space-y-3">
                  <div className="w-8 h-8 border-2 border-teal-400 border-t-transparent rounded-full animate-spin mx-auto"></div>
                  <p className="text-xs text-slate-400 font-mono">Autonomous agent is constructing optimize pathways...</p>
                </div>
              )}

              {agentResult && agentResult.actionsPlanned && (
                <div className="space-y-3">
                  {agentResult.actionsPlanned.map((action, idx) => {
                    const status = executionStatus[idx] || "pending";
                    return (
                      <div
                        key={idx}
                        className={`p-4 rounded-lg border text-xs transition-all ${
                          status === "success"
                            ? "bg-teal-950/20 border-teal-500/30"
                            : "bg-slate-950/60 border-slate-850"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <div className="space-y-1">
                            {/* Action badge */}
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase tracking-wide ${
                                action.type === "CREATE_PO"
                                  ? "bg-sky-500/10 text-sky-400 border border-sky-500/20"
                                  : action.type === "ADJUST_PRICE"
                                  ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                  : "bg-pink-500/10 text-pink-400 border border-pink-500/20"
                              }`}>
                                {action.type}
                              </span>
                              <span className="text-slate-400 font-mono text-[10px]">Action #{idx + 1}</span>
                            </div>
                            <p className="text-slate-200 font-medium leading-relaxed mt-1">
                              {action.explanation}
                            </p>
                          </div>

                          {/* Action deployment controller */}
                          <div>
                            {status === "success" && (
                              <span className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded">
                                <Check className="w-3.5 h-3.5" />
                                Deployed
                              </span>
                            )}
                            {status === "executing" && (
                              <span className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2.5 py-1 rounded animate-pulse">
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                Running
                              </span>
                            )}
                            {status === "pending" && (
                              <button
                                onClick={() => executeSingleAction(idx)}
                                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 hover:text-white text-slate-300 font-bold font-mono rounded border border-slate-700 transition-all text-[10px]"
                              >
                                Deploy Manual
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Expandable specifics depending on type */}
                        {action.type === "CREATE_PO" && (
                          <div className="mt-2.5 p-2 bg-slate-950/80 rounded border border-slate-900 font-mono text-[10px] text-slate-400 space-y-1">
                            <div>Product ID: <span className="text-slate-300">{action.productId}</span></div>
                            <div>Recommended Restock Qty: <span className="text-slate-300">{action.quantity} units</span></div>
                            <div>Fulfillment Supplier: <span className="text-slate-300">{action.supplierId}</span></div>
                          </div>
                        )}

                        {action.type === "ADJUST_PRICE" && (
                          <div className="mt-2.5 p-2 bg-slate-950/80 rounded border border-slate-900 font-mono text-[10px] text-slate-400 space-y-1">
                            <div>Target Product ID: <span className="text-slate-300">{action.productId}</span></div>
                            <div>Optimized Target Price: <span className="text-teal-400 font-bold">${action.newPrice}</span></div>
                          </div>
                        )}

                        {action.type === "SEND_EMAIL" && action.emailSubject && (
                          <div className="mt-2.5 p-2 bg-slate-950/80 rounded border border-slate-900 font-mono text-[10px] text-slate-400 space-y-1">
                            <div>Email Subject: <span className="text-slate-300">{action.emailSubject}</span></div>
                            <div className="line-clamp-2 text-slate-500 italic mt-1">"{action.emailBody}"</div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 2: BI REPORT & COMPOSER (Classic View) */}
      {activeTab === "bi" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 font-sans text-left">
          {/* Dynamic Executive BI Report - Left 6 Columns */}
          <div className="lg:col-span-6 glass-card rounded-xl p-5 flex flex-col h-[560px]">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-teal-400" />
                <h3 className="text-sm font-display font-semibold text-white">Live Enterprise BI Assessment</h3>
              </div>
              <button
                onClick={fetchBIReport}
                disabled={loadingBi}
                className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-teal-400 transition-colors"
                title="Recalculate Analysis"
              >
                <RefreshCcw className={`w-3.5 h-3.5 ${loadingBi ? "animate-spin text-teal-400" : ""}`} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 space-y-4">
              {loadingBi ? (
                <div className="py-24 text-center space-y-3">
                  <div className="w-6 h-6 border-2 border-teal-400 border-t-transparent rounded-full animate-spin mx-auto"></div>
                  <p className="text-xs text-slate-500 font-mono">Synthesizing sales ledger & physical stock balances...</p>
                </div>
              ) : biReport ? (
                <div className="prose prose-sm prose-invert max-w-none">
                  {parseMarkdown(biReport)}
                </div>
              ) : (
                <div className="text-center py-24 space-y-3">
                  <AlertTriangle className="w-6 h-6 text-slate-600 mx-auto" />
                  <p className="text-xs text-slate-500">Assessment report is offline.</p>
                  <button
                    onClick={fetchBIReport}
                    className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700"
                  >
                    Compile Report
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* AI Supplier Email Composer - Right 6 Columns */}
          <div className="lg:col-span-6 space-y-4">
            {/* Composer Config Card */}
            <div className="glass-card rounded-xl p-5">
              <div className="flex items-center space-x-2 border-b border-slate-800 pb-3 mb-4">
                <Mail className="w-4 h-4 text-teal-400" />
                <h3 className="text-sm font-display font-semibold text-white">AI Supplier Correspondence Composer</h3>
              </div>

              <div className="space-y-3">
                {/* Choose Supplier */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">Target Supplier</label>
                    <select
                      value={selectedSupplierId}
                      onChange={(e) => setSelectedSupplierId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded px-2.5 py-1.5 focus:outline-none focus:border-teal-500"
                    >
                      <option value="">-- Choose Supplier --</option>
                      {suppliers.map(s => (
                        <option key={s.id} value={s.id}>{s.name} ({s.contactName})</option>
                      ))}
                    </select>
                  </div>

                  {/* Choose Product context */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">Product Context</label>
                    <select
                      value={selectedProductId}
                      onChange={(e) => setSelectedProductId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded px-2.5 py-1.5 focus:outline-none focus:border-teal-500"
                    >
                      <option value="">-- Choose Item context --</option>
                      {products.map(p => (
                        <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Template Selection */}
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">Email Objective Template</label>
                  <select
                    value={emailTemplate}
                    onChange={(e) => setEmailTemplate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded px-2.5 py-1.5 focus:outline-none focus:border-teal-500"
                  >
                    <option value="Quote Request">Pricing Quote Request (Bulk Replenishment)</option>
                    <option value="Overdue Delivery Reminder">Overdue Delivery Reminder (Urgent Check-in)</option>
                    <option value="Defective Stock Alert">Defective Stock Alert (Credit Note Claim)</option>
                    <option value="Contract Termination Note">Contract Notice (SLA Default warning)</option>
                  </select>
                </div>

                {/* Custom details */}
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">Specific Reasons / Context</label>
                  <textarea
                    value={emailReason}
                    onChange={(e) => setEmailReason(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded px-3 py-2 h-16 resize-none focus:outline-none focus:border-teal-500"
                    placeholder="e.g. 5 packages of lithium battery packs arrived with seal cracks, request immediate replacement or 100% store credit..."
                  />
                </div>

                {/* Action button */}
                <button
                  onClick={handleGenerateEmail}
                  disabled={isGenerating || !selectedSupplierId}
                  className="w-full py-2 bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 font-bold text-xs rounded shadow transition-all flex items-center justify-center space-x-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-slate-950" />
                  <span>{isGenerating ? "Synthesizing Draft..." : "Generate AI Email Draft"}</span>
                </button>
              </div>
            </div>

            {/* Email Draft Result Viewer */}
            {generatedEmail && (
              <div className="glass-card rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-[10px] font-mono uppercase text-teal-400 tracking-wider">AI Generated SMTP Draft Outbox</span>
                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={handleCopy}
                      className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition-all"
                      title="Copy to Clipboard"
                    >
                      {copied ? <span className="text-[10px] text-teal-400">Copied!</span> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Simulated Email Canvas */}
                <div className="bg-slate-950 p-3 rounded border border-slate-850/60 font-mono text-[11px] text-slate-300 h-44 overflow-y-auto whitespace-pre-wrap leading-relaxed select-text">
                  {generatedEmail}
                </div>

                {/* Action Dispatch */}
                <button
                  onClick={handleSendEmail}
                  disabled={isSending}
                  className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded border border-slate-700 transition-colors flex items-center justify-center space-x-1.5"
                >
                  <Send className="w-3 h-3 text-teal-400" />
                  <span>{isSending ? "Dispatching..." : "Simulate Email Dispatch (Send)"}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
