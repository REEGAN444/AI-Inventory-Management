import { useState } from "react";
import { AuditLog } from "../types";
import { History, Search, Filter, Shield, Calendar, Terminal } from "lucide-react";

interface AuditTrailProps {
  auditLogs: AuditLog[];
}

export default function AuditTrail({ auditLogs }: AuditTrailProps) {
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("");

  const filteredLogs = auditLogs.filter(log => {
    const matchesSearch = log.userName.toLowerCase().includes(search.toLowerCase()) ||
                          log.action.toLowerCase().includes(search.toLowerCase()) ||
                          log.details.toLowerCase().includes(search.toLowerCase());
    const matchesAction = actionFilter ? log.action === actionFilter : true;
    return matchesSearch && matchesAction;
  });

  // Unique actions for filters
  const uniqueActions = Array.from(new Set(auditLogs.map(l => l.action)));

  return (
    <div className="space-y-4 text-left font-sans" id="audit-view">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-display font-bold tracking-tight text-white">Security & Audit Ledger</h2>
        <p className="text-xs text-slate-400">Chronological, tamper-evident ledger tracking stakeholder write transactions, authentication steps, and stock reallocations.</p>
      </div>

      {/* Search & Filters */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col md:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search ledger by cashier name, SKU actions, or audit descriptions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-teal-500 text-xs rounded-lg pl-9 pr-4 py-2.5 text-slate-200 placeholder-slate-500 focus:outline-none"
          />
        </div>

        {/* Action Type selection */}
        <div className="w-full md:w-56 shrink-0">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-lg px-3 py-2.5 focus:outline-none focus:border-teal-500"
          >
            <option value="">All Action Log Classes</option>
            {uniqueActions.map(act => (
              <option key={act} value={act}>{act}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Ledger Records Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl" id="audit-table-container">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/40 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                <th className="p-3.5">Log ID</th>
                <th className="p-3.5">Timestamp</th>
                <th className="p-3.5">Stakeholder</th>
                <th className="p-3.5">Assigned Role</th>
                <th className="p-3.5">Transaction Class</th>
                <th className="p-3.5">Audit Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300 font-mono text-[11px]">
              {filteredLogs.map((log) => {
                let actionColor = "text-teal-400 bg-teal-500/10 border-teal-500/20";
                if (log.action.includes("Delete") || log.action.includes("Write-Off")) {
                  actionColor = "text-rose-400 bg-rose-500/10 border-rose-500/20";
                } else if (log.action.includes("Login") || log.action.includes("Authenticate")) {
                  actionColor = "text-indigo-400 bg-indigo-500/10 border-indigo-500/20";
                } else if (log.action.includes("Add") || log.action.includes("Create")) {
                  actionColor = "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
                }

                return (
                  <tr key={log.id} className="hover:bg-slate-950/10 transition-colors">
                    {/* Log ID */}
                    <td className="p-3.5 text-slate-500 text-[10px]">#{log.id}</td>

                    {/* Timestamp */}
                    <td className="p-3.5 text-slate-400 font-normal">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>

                    {/* User */}
                    <td className="p-3.5 font-sans font-semibold text-slate-200">
                      {log.userName}
                    </td>

                    {/* Role */}
                    <td className="p-3.5">
                      <span className="text-[10px] font-sans bg-slate-800 text-slate-400 px-2 py-0.5 rounded border border-slate-700/50">
                        {log.userRole}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${actionColor}`}>
                        {log.action}
                      </span>
                    </td>

                    {/* Details */}
                    <td className="p-3.5 text-slate-300 font-sans tracking-wide leading-relaxed select-text max-w-xs md:max-w-md break-words">
                      {log.details}
                    </td>
                  </tr>
                );
              })}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    No matching security records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
