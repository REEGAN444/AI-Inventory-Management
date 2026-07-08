import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import {
  TrendingUp,
  Boxes,
  Warehouse,
  ShoppingBag,
  DollarSign,
  AlertTriangle,
  Flame,
  Truck,
  Users,
  Award,
  Sparkles,
  RefreshCcw,
  Percent,
  Calendar,
  Layers
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area
} from "recharts";

interface DashboardProps {
  stats: any;
  products: any[];
  suppliers: any[];
  customers: any[];
  stockMovements: any[];
  onRefresh: () => void;
}

export default function Dashboard({
  stats,
  products,
  suppliers,
  customers,
  stockMovements,
  onRefresh
}: DashboardProps) {
  const [biReport, setBiReport] = useState<string>("");
  const [loadingBi, setLoadingBi] = useState<boolean>(false);

  // Fetch AI Business Intelligence Executive Summary
  const fetchBIReport = async () => {
    setLoadingBi(true);
    try {
      const response = await apiFetch("/api/ai/bi");
      const data = await response.json();
      if (data.report) {
        setBiReport(data.report);
      }
    } catch (err) {
      console.error("Failed to load AI BI: ", err);
    } finally {
      setLoadingBi(false);
    }
  };

  useEffect(() => {
    fetchBIReport();
  }, []);

  // Simple Markdown Renderer for the AI Executive Report
  const renderMarkdown = (text: string) => {
    if (!text) return null;
    return text.split("\n").map((line, idx) => {
      let processedLine = line;

      // Bold highlights
      const boldRegex = /\*\*(.*?)\*\*/g;
      const boldMatches = processedLine.match(boldRegex);
      if (boldMatches) {
        boldMatches.forEach(match => {
          const rawText = match.replace(/\*\*/g, "");
          processedLine = processedLine.replace(match, `<strong class="font-bold text-teal-400 font-sans">${rawText}</strong>`);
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

      const trimmedLine = line.trim();
      if (trimmedLine.startsWith("### ")) {
        const content = processedLine.replace("### ", "");
        return <h4 key={idx} className="text-base font-semibold text-teal-400 mt-4 mb-2 font-display" dangerouslySetInnerHTML={{ __html: content }} />;
      }
      if (trimmedLine.startsWith("#### ")) {
        const content = processedLine.replace("#### ", "");
        return <h5 key={idx} className="text-sm font-semibold text-slate-200 mt-3 mb-1.5" dangerouslySetInnerHTML={{ __html: content }} />;
      }
      if (trimmedLine.startsWith("* ") || trimmedLine.startsWith("- ")) {
        let cleanHTML = processedLine.trim();
        if (cleanHTML.startsWith("* ")) cleanHTML = cleanHTML.substring(2);
        else if (cleanHTML.startsWith("- ")) cleanHTML = cleanHTML.substring(2);
        return <li key={idx} className="text-xs text-slate-300 ml-4 list-disc py-0.5 leading-relaxed" dangerouslySetInnerHTML={{ __html: cleanHTML }} />;
      }
      if (trimmedLine === "") {
        return <div key={idx} className="h-2"></div>;
      }
      return <p key={idx} className="text-xs text-slate-300 leading-relaxed mb-1" dangerouslySetInnerHTML={{ __html: processedLine }} />;
    });
  };

  // Recharts: Prep Category data
  const categoryCounts: { [key: string]: { value: number; cost: number } } = {};
  products.forEach(p => {
    const catName = p.categoryId === "CAT01" ? "Hardware" :
                    p.categoryId === "CAT02" ? "Mobile" :
                    p.categoryId === "CAT03" ? "Peripherals" :
                    p.categoryId === "CAT04" ? "Furniture" : "Consumables";
    if (!categoryCounts[catName]) {
      categoryCounts[catName] = { value: 0, cost: 0 };
    }
    categoryCounts[catName].value += p.stock;
    categoryCounts[catName].cost += p.stock * p.cost;
  });

  const pieData = Object.keys(categoryCounts).map(name => ({
    name,
    value: categoryCounts[name].cost
  })).filter(item => item.value > 0);

  const PIE_COLORS = ["#0ea5e9", "#14b8a6", "#f59e0b", "#a855f7", "#ec4899"];

  // Recharts: Prep Monthly sales mock data for visualization
  const salesHistoryChart = [
    { name: "Mon", Sales: 4200, Profit: 1800 },
    { name: "Tue", Sales: 6800, Profit: 2400 },
    { name: "Wed", Sales: 5100, Profit: 1900 },
    { name: "Thu", Sales: 8400, Profit: 3100 },
    { name: "Fri", Sales: 11000, Profit: 4200 },
    { name: "Sat", Sales: 7200, Profit: 2800 },
    { name: "Sun", Sales: stats.totalRevenue || 4000, Profit: stats.totalProfit || 1500 }
  ];

  return (
    <div className="space-y-6" id="dashboard-view">
      {/* Top Controls & Greeting */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold tracking-tight text-white">Operational Control Center</h2>
          <p className="text-xs text-slate-400 font-sans">Enterprise standings and real-time inventory assets audit ledger.</p>
        </div>
        <div className="flex items-center space-x-3 self-start md:self-auto">
          <button
            onClick={onRefresh}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 text-xs bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-300 font-medium transition-all"
          >
            <RefreshCcw className="w-3.5 h-3.5 text-teal-400" />
            <span>Sync Assets</span>
          </button>
          <button
            onClick={fetchBIReport}
            disabled={loadingBi}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 text-xs bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold rounded-lg transition-all shadow-lg shadow-teal-500/10"
          >
            <Sparkles className="w-3.5 h-3.5 text-slate-950 animate-pulse" />
            <span>{loadingBi ? "Auditing..." : "Trigger AI Advisor"}</span>
          </button>
        </div>
      </div>

      {/* 14 KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {/* Today's Sales */}
        <div className="glass-card p-3 rounded-xl flex flex-col justify-between" id="kpi-today-sales">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-semibold uppercase tracking-wider font-display">Daily Revenue</span>
            <DollarSign className="w-4 h-4 text-teal-500" />
          </div>
          <div className="mt-2">
            <h3 className="text-lg font-mono font-bold text-white">${(stats.totalRevenue).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</h3>
            <span className="text-[9px] text-emerald-400 font-semibold">↑ 14.2% today</span>
          </div>
        </div>

        {/* Today's Profit */}
        <div className="glass-card p-3 rounded-xl flex flex-col justify-between" id="kpi-today-profit">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-semibold uppercase tracking-wider font-display">Daily Margin</span>
            <Percent className="w-4 h-4 text-purple-400" />
          </div>
          <div className="mt-2">
            <h3 className="text-lg font-mono font-bold text-white">${(stats.totalProfit).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</h3>
            <span className="text-[9px] text-emerald-400 font-semibold">↑ 18.5% margin</span>
          </div>
        </div>

        {/* Total Sales Invoices */}
        <div className="glass-card p-3 rounded-xl flex flex-col justify-between" id="kpi-sales-orders">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-semibold uppercase tracking-wider font-display">Sales Count</span>
            <ShoppingBag className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-2">
            <h3 className="text-lg font-mono font-bold text-white">{stats.totalSales} Orders</h3>
            <span className="text-[9px] text-slate-400">POS fulfillment active</span>
          </div>
        </div>

        {/* Warehouse Asset Value */}
        <div className="glass-card p-3 rounded-xl flex flex-col justify-between" id="kpi-inventory-value">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-semibold uppercase tracking-wider font-display">Asset Value</span>
            <Warehouse className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2">
            <h3 className="text-lg font-mono font-bold text-white">${stats.inventoryValue.toLocaleString()}</h3>
            <span className="text-[9px] text-slate-400">At Cost accounting</span>
          </div>
        </div>

        {/* Total Products */}
        <div className="glass-card p-3 rounded-xl flex flex-col justify-between" id="kpi-total-products">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-semibold uppercase tracking-wider font-display">SKU Catalog</span>
            <Boxes className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-2">
            <h3 className="text-lg font-mono font-bold text-white">{stats.totalProducts} Items</h3>
            <span className="text-[9px] text-teal-400">{products.reduce((acc, p) => acc + p.stock, 0)} units total</span>
          </div>
        </div>

        {/* Low Stock Items */}
        <div className="glass-card p-3 rounded-xl flex flex-col justify-between" id="kpi-low-stock">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-semibold uppercase tracking-wider font-display">Low Stock</span>
            <AlertTriangle className="w-4 h-4 text-yellow-500" />
          </div>
          <div className="mt-2">
            <h3 className="text-lg font-mono font-bold text-yellow-500">{stats.lowStockCount} SKUs</h3>
            <span className="text-[9px] text-yellow-400/80 font-semibold">Needs restock PO</span>
          </div>
        </div>

        {/* Out of stock */}
        <div className="glass-card p-3 rounded-xl flex flex-col justify-between" id="kpi-out-stock">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-semibold uppercase tracking-wider font-display">Stockouts</span>
            <Flame className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-2">
            <h3 className="text-lg font-mono font-bold text-rose-500">{stats.outOfStockCount} SKUs</h3>
            <span className="text-[9px] text-rose-400 font-semibold">Immediate attention</span>
          </div>
        </div>
      </div>

      {/* Second row of KPIs (Extended Supply Chain) */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {/* Suppliers */}
        <div className="glass-card p-3 rounded-xl flex flex-col justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider font-display text-slate-500">Suppliers</span>
          <div className="mt-2 flex items-baseline justify-between">
            <h4 className="text-base font-mono font-bold text-slate-300">{suppliers.length} active</h4>
            <Award className="w-3.5 h-3.5 text-amber-500" />
          </div>
        </div>

        {/* Customers */}
        <div className="glass-card p-3 rounded-xl flex flex-col justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider font-display text-slate-500">Customers</span>
          <div className="mt-2 flex items-baseline justify-between">
            <h4 className="text-base font-mono font-bold text-slate-300">{customers.length} registered</h4>
            <Users className="w-3.5 h-3.5 text-blue-500" />
          </div>
        </div>

        {/* Pending POs */}
        <div className="glass-card p-3 rounded-xl flex flex-col justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider font-display text-slate-500">Pending POs</span>
          <div className="mt-2 flex items-baseline justify-between">
            <h4 className="text-base font-mono font-bold text-slate-300">{stats.pendingPOs} active</h4>
            <Truck className="w-3.5 h-3.5 text-sky-400" />
          </div>
        </div>

        {/* Expired Products */}
        <div className="glass-card p-3 rounded-xl flex flex-col justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider font-display text-slate-500">Expired Items</span>
          <div className="mt-2 flex items-baseline justify-between">
            <h4 className={`text-base font-mono font-bold ${stats.expiredCount > 0 ? "text-orange-500 animate-pulse" : "text-slate-400"}`}>{stats.expiredCount} batches</h4>
            <Calendar className="w-3.5 h-3.5 text-orange-400" />
          </div>
        </div>

        {/* Total Warehouses */}
        <div className="glass-card p-3 rounded-xl flex flex-col justify-between col-span-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider font-display text-slate-500">Warehouses</span>
          <div className="mt-2 flex items-baseline justify-between">
            <h4 className="text-base font-mono font-bold text-slate-300">2 locations</h4>
            <Layers className="w-3.5 h-3.5 text-teal-400" />
          </div>
        </div>

        {/* Total Retail Worth */}
        <div className="glass-card p-3 rounded-xl flex flex-col justify-between col-span-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider font-display text-slate-500">Turnover Potential</span>
          <div className="mt-2 flex items-baseline justify-between">
            <h4 className="text-base font-mono font-bold text-emerald-400">${stats.retailWorth.toLocaleString()}</h4>
            <span className="text-[9px] text-slate-500">Est. markup of +35%</span>
          </div>
        </div>
      </div>

      {/* Main Panel Grid: Charts on left, AI Business Assistant on right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Charts & Timelines */}
        <div className="lg:col-span-2 space-y-6">
          {/* Sales velocity trend chart */}
          <div className="glass-card p-5 rounded-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-display font-semibold text-white">Daily Sales & Gross Profit Velocity</h3>
                <p className="text-[11px] text-slate-400">Weekly operational audit track with current sales margins.</p>
              </div>
              <TrendingUp className="w-4 h-4 text-teal-500" />
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesHistoryChart} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#14b8a6" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a855f7" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #334155" }}
                    labelStyle={{ color: "#94a3b8", fontSize: "11px", fontWeight: 600 }}
                    itemStyle={{ fontSize: "11px", padding: "2px 0" }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }} />
                  <Area type="monotone" dataKey="Sales" stroke="#14b8a6" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" />
                  <Area type="monotone" dataKey="Profit" stroke="#a855f7" strokeWidth={2} fillOpacity={1} fill="url(#colorProfit)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Asset distribution pie chart */}
            <div className="glass-card p-5 rounded-xl">
              <h3 className="text-sm font-display font-semibold text-white mb-3">Asset Investment by Category</h3>
              <div className="h-48 flex items-center justify-center relative">
                {pieData.length === 0 ? (
                  <span className="text-xs text-slate-500">No stock assets loaded.</span>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => [`$${value.toLocaleString()}`, "Capital Held"]}
                        contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #334155" }}
                        itemStyle={{ fontSize: "10px", color: "#f8fafc" }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
                {/* Center total worth text */}
                <div className="absolute text-center">
                  <span className="text-[10px] text-slate-400 font-mono uppercase tracking-widest block">Total Asset</span>
                  <span className="text-sm font-mono font-bold text-white">${stats.inventoryValue.toLocaleString()}</span>
                </div>
              </div>
              {/* Pie legend */}
              <div className="flex flex-wrap gap-x-4 gap-y-2 justify-center mt-2">
                {pieData.map((entry, idx) => (
                  <div key={entry.name} className="flex items-center space-x-1.5 text-[10px] text-slate-400">
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}></span>
                    <span className="truncate">{entry.name}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Stock Movement Timeline List */}
            <div className="glass-card p-5 rounded-xl">
              <h3 className="text-sm font-display font-semibold text-white mb-3">Stock Movements Timeline</h3>
              <div className="space-y-3 overflow-y-auto max-h-48 pr-1">
                {stockMovements.slice(0, 4).map((movement) => {
                  const isPositive = ["IN", "TRANSFER"].includes(movement.type);
                  return (
                    <div key={movement.id} className="flex items-center justify-between p-2 rounded bg-slate-950 border border-slate-800/40 text-[11px]">
                      <div className="truncate pr-2">
                        <span className="font-medium text-slate-200 block truncate">{movement.productName}</span>
                        <span className="text-[10px] text-slate-500 font-mono block truncate">{movement.reason}</span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className={`font-mono font-semibold block ${isPositive ? "text-emerald-400" : "text-rose-400"}`}>
                          {isPositive ? "+" : "-"}{movement.quantity}
                        </span>
                        <span className="text-[9px] text-slate-500 font-mono block">
                          {new Date(movement.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  );
                })}
                {stockMovements.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-8">No recent stock movements recorded.</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* AI Business Intelligence Advisor Panel */}
        <div className="glass-card p-5 rounded-xl flex flex-col h-full">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-teal-400 animate-pulse" />
              <h3 className="text-sm font-display font-bold text-white">AI Executive BI Advisor</h3>
            </div>
            <span className="text-[10px] bg-teal-500/10 text-teal-400 border border-teal-500/20 px-2 py-0.5 rounded font-mono font-bold">GEMINI 3.5</span>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[420px] space-y-4 pr-1">
            {loadingBi ? (
              <div className="space-y-3 py-12 text-center">
                <div className="w-6 h-6 border-2 border-teal-400 border-t-transparent rounded-full animate-spin mx-auto"></div>
                <p className="text-xs text-slate-400 font-mono">Running deep business SWOT audit...</p>
              </div>
            ) : biReport ? (
              <div className="prose prose-sm prose-invert max-w-none">
                {renderMarkdown(biReport)}
              </div>
            ) : (
              <div className="text-center py-12 space-y-3">
                <AlertTriangle className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-xs text-slate-500">Operational Audit hasn't been compiled today.</p>
                <button
                  onClick={fetchBIReport}
                  className="px-3 py-1.5 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded border border-slate-700 transition-colors"
                >
                  Generate SWOT Report
                </button>
              </div>
            )}
          </div>

          <div className="border-t border-slate-800 pt-3 mt-4 text-[10px] text-slate-500 font-mono text-center">
            AI advice dynamically grounded against physical warehouse quantities.
          </div>
        </div>
      </div>
    </div>
  );
}
