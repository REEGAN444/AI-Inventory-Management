import React, { useState, useEffect } from "react";
import { WorkflowLog, User } from "../types";
import {
  Workflow,
  Sparkles,
  Play,
  History,
  CheckCircle,
  Clock,
  AlertTriangle,
  Flame,
  UserCheck
} from "lucide-react";

interface AutomationHubProps {
  workflowLogs: WorkflowLog[];
  onTriggerWorkflow: (timeOfDay: "Morning" | "Afternoon" | "Evening" | "AI_Forecaster") => void;
  currentUser: User;
}

export default function AutomationHub({
  workflowLogs,
  onTriggerWorkflow,
  currentUser
}: AutomationHubProps) {
  const [running, setRunning] = useState<string | null>(null);

  const triggerCycle = (timeOfDay: "Morning" | "Afternoon" | "Evening" | "AI_Forecaster") => {
    setRunning(timeOfDay);
    setTimeout(() => {
      onTriggerWorkflow(timeOfDay);
      setRunning(null);
      if (timeOfDay === "AI_Forecaster") {
        alert("AI Forecasting & Restock Predictor Cycle finalized! Evaluated product velocities, calculated near-term depletion parameters, and queued predictive notifications.");
      } else {
        alert(`${timeOfDay} Automation Cycle executed successfully! Checked safety reserves, scanned expired batches, and sent out automated restocking drafts.`);
      }
    }, 1200);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 font-sans text-left" id="automation-view">
      {/* Trigger Board - Left 5 Columns */}
      <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
          <Workflow className="w-5 h-5 text-teal-400" />
          <div>
            <h3 className="text-sm font-semibold text-slate-200">ERP Workflow Automation Engines</h3>
            <p className="text-[11px] text-slate-400">Trigger simulated EOD routines, safety-limit sweeps, and automatic restocking actions.</p>
          </div>
        </div>

        <div className="space-y-3.5 pt-2">
          {/* Morning Trigger */}
          <div className="p-3 bg-slate-950 border border-slate-800/80 rounded-lg flex items-center justify-between">
            <div className="space-y-1 pr-3">
              <span className="text-teal-400 font-semibold text-xs block">1. Morning Inventory Sweep</span>
              <p className="text-[10px] text-slate-400">Scans all shelf expirations, reports spoiled batches, and notifies supervisors of stock safety outlays.</p>
            </div>
            <button
              onClick={() => triggerCycle("Morning")}
              disabled={!!running}
              className="px-3.5 py-1.5 text-xs bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 font-bold rounded shadow transition-all shrink-0 flex items-center space-x-1"
            >
              <Play className="w-3 h-3 text-slate-950 fill-slate-950" />
              <span>{running === "Morning" ? "Running..." : "Run"}</span>
            </button>
          </div>

          {/* Afternoon Trigger */}
          <div className="p-3 bg-slate-950 border border-slate-800/80 rounded-lg flex items-center justify-between">
            <div className="space-y-1 pr-3">
              <span className="text-indigo-400 font-semibold text-xs block">2. Mid-Day Replenishment Cycle</span>
              <p className="text-[10px] text-slate-400">Compares current stock balances against minimum reserves and automatically draft restock POs for suppliers.</p>
            </div>
            <button
              onClick={() => triggerCycle("Afternoon")}
              disabled={!!running}
              className="px-3.5 py-1.5 text-xs bg-indigo-500 hover:bg-indigo-400 disabled:opacity-40 text-slate-950 font-bold rounded shadow transition-all shrink-0 flex items-center space-x-1"
            >
              <Play className="w-3 h-3 text-slate-950 fill-slate-950" />
              <span>{running === "Afternoon" ? "Running..." : "Run"}</span>
            </button>
          </div>

          {/* Evening Trigger */}
          <div className="p-3 bg-slate-950 border border-slate-800/80 rounded-lg flex items-center justify-between">
            <div className="space-y-1 pr-3">
              <span className="text-purple-400 font-semibold text-xs block">3. Evening Ledger Audit Sweep</span>
              <p className="text-[10px] text-slate-400">Reconciles POS sales figures, compiles gross margins, writes daily audit logs, and clears cache buffers.</p>
            </div>
            <button
              onClick={() => triggerCycle("Evening")}
              disabled={!!running}
              className="px-3.5 py-1.5 text-xs bg-purple-500 hover:bg-purple-400 disabled:opacity-40 text-slate-950 font-bold rounded shadow transition-all shrink-0 flex items-center space-x-1"
            >
              <Play className="w-3 h-3 text-slate-950 fill-slate-950" />
              <span>{running === "Evening" ? "Running..." : "Run"}</span>
            </button>
          </div>

          {/* AI Restock Predictor Trigger */}
          <div className="p-3 bg-slate-950 border border-teal-500/20 rounded-lg flex items-center justify-between shadow-lg shadow-teal-500/[0.02]">
            <div className="space-y-1 pr-3">
              <span className="text-amber-400 font-semibold text-xs flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> 4. AI Restock Predictor Sweep
              </span>
              <p className="text-[10px] text-slate-400">Employs Gemini ML projection over seasonal order velocity to flag products nearing depletion and queue preventative alerts.</p>
            </div>
            <button
              onClick={() => triggerCycle("AI_Forecaster")}
              disabled={!!running}
              className="px-3 py-1.5 text-xs bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold rounded shadow transition-all shrink-0 flex items-center space-x-1 font-mono tracking-wide"
            >
              <Play className="w-3 h-3 text-slate-950 fill-slate-950" />
              <span>{running === "AI_Forecaster" ? "Sweeping..." : "Run AI"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Execution logs - Right 7 Columns */}
      <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col h-[420px]">
        <div className="flex items-center space-x-2 border-b border-slate-800 pb-3 mb-4">
          <History className="w-5 h-5 text-teal-400" />
          <h3 className="text-sm font-semibold text-slate-200">Automation Cycles Audit Trail</h3>
        </div>

        <div className="flex-1 overflow-y-auto pr-1 space-y-3">
          {workflowLogs.map((log) => {
            let cycleColor = "text-teal-400 bg-teal-500/10 border-teal-500/20";
            if (log.timeOfDay === "Afternoon") {
              cycleColor = "text-indigo-400 bg-indigo-500/10 border-indigo-500/20";
            } else if (log.timeOfDay === "Evening") {
              cycleColor = "text-purple-400 bg-purple-500/10 border-purple-500/20";
            } else if (log.timeOfDay === "AI_Forecaster") {
              cycleColor = "text-amber-400 bg-amber-500/10 border-amber-500/20";
            }

            return (
              <div key={log.id} className="p-3 bg-slate-950 border border-slate-850 rounded-lg flex flex-col space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${cycleColor}`}>
                      {log.timeOfDay === "AI_Forecaster" ? "AI FORECASTER" : `${log.timeOfDay.toUpperCase()} CYCLE`}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">#{log.id}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>

                <div className="text-slate-300 leading-relaxed text-[11px] font-mono select-text bg-slate-900/60 p-2 rounded border border-slate-800/40 whitespace-pre-line">
                  {log.actionsExecuted.join("\n")}
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                  <span className="flex items-center gap-1"><UserCheck className="w-3.5 h-3.5 text-slate-600" /> System Scheduler Event</span>
                  <span className="flex items-center gap-1 text-emerald-400 font-bold"><CheckCircle className="w-3 h-3" /> {log.summary}</span>
                </div>
              </div>
            );
          })}
          {workflowLogs.length === 0 && (
            <div className="py-24 text-center space-y-2 text-slate-500 text-xs">
              <Clock className="w-6 h-6 mx-auto stroke-[1.2] text-slate-700" />
              <p>No automation cycles run in this session. Click any "Run" button to initiate.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
