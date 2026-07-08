import React, { useState, useEffect } from "react";
import { apiFetch } from "../lib/api";
import { 
  Mail, 
  Send, 
  RefreshCw, 
  CheckCircle, 
  AlertTriangle, 
  Eye, 
  Settings, 
  Database, 
  Terminal, 
  Server,
  Inbox,
  UserCheck
} from "lucide-react";
import { User } from "../types";

interface EmailLog {
  id: string;
  timestamp: string;
  to: string;
  subject: string;
  body: string;
  html?: string;
  status: "Sent" | "Failed";
  error?: string | null;
  type: "low_stock" | "test" | "replenishment";
  triggerProduct?: string;
}

interface SMTPStatus {
  enabled: boolean;
  host: string;
  port: number;
  user: string;
  recipient: string;
  isRealSMTP: boolean;
}

interface EmailGatewayProps {
  currentUser: User;
}

export default function EmailGateway({ currentUser }: EmailGatewayProps) {
  const [smtp, setSmtp] = useState<SMTPStatus | null>(null);
  const [logs, setLogs] = useState<EmailLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState<EmailLog | null>(null);
  
  // Test Email state
  const [testRecipient, setTestRecipient] = useState("reeganrock81@gmail.com");
  const [testMessage, setTestMessage] = useState("This is a diagnostic verification to check that low stock notifications are routing successfully.");
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const fetchEmailState = async () => {
    setLoading(true);
    try {
      const [smtpRes, logsRes] = await Promise.all([
        apiFetch("/api/emails/smtp"),
        apiFetch("/api/emails/logs")
      ]);
      const smtpData = await smtpRes.json();
      const logsData = await logsRes.json();
      setSmtp(smtpData);
      setLogs(logsData);
      
      // Auto-select first email if none selected
      if (logsData.length > 0 && !selectedEmail) {
        setSelectedEmail(logsData[0]);
      }
    } catch (err) {
      console.error("Failed to load email gateway state:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmailState();
  }, []);

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingTest(true);
    setTestResult(null);
    try {
      const res = await apiFetch("/api/emails/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient: testRecipient,
          message: testMessage,
          userId: currentUser.id
        })
      });
      const data = await res.json();
      if (data.success) {
        if (data.logEntry && data.logEntry.status === "Failed") {
          setTestResult({
            success: false,
            message: `SMTP Gateway Dispatch Failed: ${data.logEntry.error || "Authentication or network error. Please verify your SMTP settings."}`
          });
        } else {
          setTestResult({ success: true, message: "Diagnostic verification email dispatched successfully!" });
        }
        await fetchEmailState(); // refresh logs
        // Auto select the newly created email
        if (logs.length > 0) {
          setSelectedEmail(logs[0]);
        }
      } else {
        setTestResult({ success: false, message: data.message || "Email dispatch failed. Check SMTP configurations." });
      }
    } catch (err: any) {
      setTestResult({ success: false, message: err.message || "Failed to establish network connection to gateway." });
    } finally {
      setSendingTest(false);
    }
  };

  return (
    <div className="space-y-6 text-left" id="email-gateway-panel">
      {/* View Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h2 className="text-xl font-display font-bold text-white tracking-tight flex items-center gap-2">
            <Mail className="w-5 h-5 text-teal-400" />
            Stock Notification Email Gateway
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Configure SMTP nodes, manage notification rules, and audit low-stock email triggers.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchEmailState}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs font-medium text-slate-300 hover:text-white transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync Gateway
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Configs & Diagnostic Test */}
        <div className="lg:col-span-1 space-y-6">
          {/* SMTP Gateway Status */}
          <div className="bg-slate-900/50 border border-slate-800/80 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono">SMTP Node Topology</span>
              {smtp?.isRealSMTP ? (
                <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono rounded">
                  ● ACTIVE SMTP
                </span>
              ) : (
                <span className="px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-mono rounded">
                  ● SIMULATION MODE
                </span>
              )}
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">SMTP Host</span>
                <span className="font-mono text-slate-200">{smtp?.host || "smtp.gmail.com"}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">SMTP Port</span>
                <span className="font-mono text-slate-200">{smtp?.port || "587 (TLS)"}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Sender Account</span>
                <span className="font-mono text-slate-300 truncate max-w-[150px]">{smtp?.user || "alerts@inventoryai.com"}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Alert Destination</span>
                <span className="font-mono text-teal-400 font-bold truncate max-w-[180px]" title={smtp?.recipient}>
                  {smtp?.recipient || "reeganrock81@gmail.com"}
                </span>
              </div>
            </div>

            <div className="p-3 bg-slate-950 border border-slate-800/60 rounded-lg text-[11px] leading-relaxed text-slate-400 space-y-2">
              <div>
                <span className="font-bold text-slate-300 block mb-1">💡 How Email Alerts Trigger</span>
                Whenever a product drops to or below its defined safety stock (<span className="text-teal-400">Min Stock</span>), the server instantly fires an alert to <span className="text-slate-200 underline">{smtp?.recipient || "your email"}</span>.
              </div>
              <div className="pt-2 border-t border-slate-800/50">
                <span className="font-bold text-amber-400 block mb-1">⚙️ How to Send Real Emails:</span>
                Configure <code className="text-slate-300 font-mono">SMTP_USER</code> and <code className="text-slate-300 font-mono">SMTP_PASSWORD</code> in your **AI Studio Settings / Secrets panel**. If you are using Gmail, make sure to generate and use a **Google App Password** rather than your main account password.
              </div>
            </div>
          </div>

          {/* Diagnostic SMTP Verification Test Form */}
          <div className="bg-slate-900/50 border border-slate-800/80 rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono flex items-center gap-1.5">
                <Terminal className="w-4 h-4 text-teal-400" />
                Gateway Diagnostic Trigger
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                Fires a verification SMTP probe packet directly through the relay network.
              </p>
            </div>

            <form onSubmit={handleSendTest} className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono text-slate-400">Recipient Email Address</label>
                <input
                  type="email"
                  required
                  value={testRecipient}
                  onChange={(e) => setTestRecipient(e.target.value)}
                  placeholder="e.g. reeganrock81@gmail.com"
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-slate-200 focus:border-teal-500 focus:outline-none font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono text-slate-400">Diagnostic Message Payload</label>
                <textarea
                  rows={3}
                  required
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-slate-300 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={sendingTest}
                className="w-full py-2 bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 font-bold rounded flex items-center justify-center gap-1.5 transition-colors font-mono uppercase text-[11px]"
              >
                {sendingTest ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Transmitting Probe...
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    Trigger Diagnostic Mail
                  </>
                )}
              </button>
            </form>

            {testResult && (
              <div className={`p-3 rounded-lg border text-[11px] leading-relaxed flex gap-2 ${
                testResult.success 
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                  : "bg-rose-500/10 border-rose-500/20 text-rose-400"
              }`}>
                {testResult.success ? (
                  <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <div>
                  <span className="font-bold block">{testResult.success ? "Probe Completed" : "Transmission Error"}</span>
                  <p className="mt-0.5 opacity-90">{testResult.message}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center/Right Column - Outbox Ledger & Render Template */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Outbox Ledger List */}
          <div className="bg-slate-900/50 border border-slate-800/80 rounded-xl p-4 flex flex-col h-[500px]">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3 shrink-0">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono flex items-center gap-1.5">
                <Inbox className="w-4 h-4 text-teal-400" />
                Dispatched Outbox Log ({logs.length})
              </h3>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {logs.map((email) => (
                <button
                  key={email.id}
                  onClick={() => setSelectedEmail(email)}
                  className={`w-full text-left p-3 rounded-lg border transition-all flex flex-col gap-1.5 relative ${
                    selectedEmail?.id === email.id
                      ? "bg-slate-950 border-teal-500/60 shadow-lg shadow-teal-500/5"
                      : "bg-slate-950/40 border-slate-800/50 hover:border-slate-700/60"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-slate-400">
                      {new Date(email.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                    <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold uppercase ${
                      email.status === "Sent" 
                        ? "bg-emerald-500/10 text-emerald-400" 
                        : "bg-rose-500/10 text-rose-400"
                    }`}>
                      {email.status}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-slate-200 truncate">{email.subject}</h4>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">To: {email.to}</p>
                  </div>

                  <div className="flex items-center justify-between mt-1 pt-1.5 border-t border-slate-900/50">
                    <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-semibold ${
                      email.type === "low_stock" 
                        ? "bg-rose-950/40 text-rose-400 border border-rose-900/30" 
                        : email.type === "test"
                        ? "bg-blue-950/40 text-blue-400 border border-blue-900/30"
                        : "bg-slate-800 text-slate-400"
                    }`}>
                      {email.type.toUpperCase().replace("_", " ")}
                    </span>
                    <span className="text-[9px] font-mono text-slate-500">{email.id}</span>
                  </div>
                </button>
              ))}

              {logs.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
                  <Mail className="w-8 h-8 text-slate-700 mb-2 stroke-[1.5]" />
                  <p className="text-xs font-medium">Outbox ledger is empty.</p>
                  <p className="text-[10px] text-slate-600 mt-1">Low-stock trigger sweeps or test commands will log alerts here.</p>
                </div>
              )}
            </div>
          </div>

          {/* HTML Template Render Sandbox */}
          <div className="bg-slate-900/50 border border-slate-800/80 rounded-xl p-4 flex flex-col h-[500px]">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3 shrink-0">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-teal-400" />
                Live HTML Mail Preview
              </span>
            </div>

            {selectedEmail ? (
              <div className="flex-1 flex flex-col">
                {/* Email Header parameters */}
                <div className="bg-slate-950 p-3 rounded-t-lg border-t border-x border-slate-800/80 text-xs space-y-1 text-[11px] text-slate-400 font-mono">
                  <div><span className="text-slate-500 font-semibold">From:</span> {selectedEmail.type === "test" ? "SMTP Test Client" : "InventoryAI ERP System"} &lt;alerts@inventoryai.com&gt;</div>
                  <div><span className="text-slate-500 font-semibold">To:</span> {selectedEmail.to}</div>
                  <div><span className="text-slate-500 font-semibold">Subject:</span> <span className="text-slate-200 font-bold">{selectedEmail.subject}</span></div>
                </div>

                {/* Email HTML template viewport in an iframe */}
                <div className="flex-1 bg-white rounded-b-lg border border-slate-800 overflow-hidden flex flex-col">
                  {selectedEmail.html ? (
                    <iframe
                      title="HTML Email Content Preview"
                      srcDoc={selectedEmail.html}
                      className="w-full h-full border-none bg-white"
                      sandbox="allow-same-origin"
                    />
                  ) : (
                    <div className="p-4 overflow-y-auto font-mono text-xs text-slate-800 bg-slate-50 h-full whitespace-pre-wrap leading-relaxed">
                      {selectedEmail.body}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-500">
                <Eye className="w-8 h-8 text-slate-700 mb-2 stroke-[1.5]" />
                <p className="text-xs font-medium">No email selected.</p>
                <p className="text-[10px] text-slate-600 mt-1">Select an outbox ledger log entry to inspect its rendered responsive design.</p>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
