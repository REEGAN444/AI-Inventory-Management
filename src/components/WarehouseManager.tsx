import React, { useState } from "react";
import { Product, StockMovement, User } from "../types";
import {
  Warehouse,
  ArrowRightLeft,
  Trash2,
  ListFilter,
  CheckCircle,
  MapPin,
  Calendar,
  Layers,
  Sparkles,
  Search,
  UserCheck
} from "lucide-react";

interface WarehouseManagerProps {
  products: Product[];
  stockMovements: StockMovement[];
  onTransfer: (productId: string, quantity: number, fromWh: string, toWh: string, reason: string) => void;
  onWritedown: (productId: string, quantity: number, type: "DAMAGE" | "EXPIRED", reason: string) => void;
  currentUser: User;
}

export default function WarehouseManager({
  products,
  stockMovements,
  onTransfer,
  onWritedown,
  currentUser
}: WarehouseManagerProps) {
  const [activeSubTab, setActiveSubTab] = useState<"status" | "transfer" | "damage" | "logs">("status");

  // Transfer state
  const [transferProduct, setTransferProduct] = useState("");
  const [transferQty, setTransferQty] = useState(1);
  const [sourceWh, setSourceWh] = useState("Warehouse A (Main Tech)");
  const [destWh, setDestWh] = useState("Warehouse B (Logistics Hub)");
  const [transferReason, setTransferReason] = useState("");

  // Writedown state
  const [writeProduct, setWriteProduct] = useState("");
  const [writeQty, setWriteQty] = useState(1);
  const [writeType, setWriteType] = useState<"DAMAGE" | "EXPIRED">("DAMAGE");
  const [writeReason, setWriteReason] = useState("");

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferProduct || transferQty <= 0 || sourceWh === destWh) {
      alert("Please ensure valid fields and different warehouses.");
      return;
    }
    const prod = products.find(p => p.id === transferProduct);
    if (!prod) return;

    if (prod.stock < transferQty) {
      alert(`Insufficient stock in warehouse! Available: ${prod.stock}`);
      return;
    }

    onTransfer(transferProduct, transferQty, sourceWh, destWh, transferReason);
    setTransferQty(1);
    setTransferReason("");
    alert("Stock Transfer completed successfully!");
  };

  const handleWritedownSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!writeProduct || writeQty <= 0) {
      alert("Please select a valid product and quantity.");
      return;
    }
    const prod = products.find(p => p.id === writeProduct);
    if (!prod) return;

    if (prod.stock < writeQty) {
      alert(`Insufficient stock to write-off! Available: ${prod.stock}`);
      return;
    }

    onWritedown(writeProduct, writeQty, writeType, writeReason);
    setWriteQty(1);
    setWriteReason("");
    alert("Inventory writedown recorded successfully!");
  };

  // Warehouse summaries
  const warehouseAProducts = products.filter(p => p.warehouseLocation.includes("Warehouse A") || p.warehouseLocation.includes("Aisle A") || p.warehouseLocation.includes("Cabinet B") || p.warehouseLocation.includes("Locker"));
  const warehouseBProducts = products.filter(p => p.warehouseLocation.includes("Warehouse B") || p.warehouseLocation.includes("Furniture") || p.warehouseLocation.includes("Aisle B") || p.warehouseLocation.includes("Aisle C"));

  const whAValue = warehouseAProducts.reduce((acc, p) => acc + (p.stock * p.cost), 0);
  const whBValue = warehouseBProducts.reduce((acc, p) => acc + (p.stock * p.cost), 0);

  return (
    <div className="space-y-6" id="warehouses-view">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-display font-bold tracking-tight text-white">Multi-Warehouse Allocation Hub</h2>
        <p className="text-xs text-slate-400">Handle physical stock allocations, perform inter-facility transfers, and record damage writedowns.</p>
      </div>

      {/* Warehouse Value Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Warehouse A Card */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl flex items-center justify-between" id="wh-card-a">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-400"></span>
              <h3 className="text-sm font-semibold text-slate-200">Warehouse A (Tech Core)</h3>
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-500 font-mono block">CAPITAL LOCKED</span>
              <span className="text-xl font-mono font-bold text-white">${whAValue.toLocaleString()}</span>
            </div>
            <p className="text-[10px] text-slate-400 font-mono">Location: Seattle Headquarters | {warehouseAProducts.length} master SKUs</p>
          </div>
          <Warehouse className="w-10 h-10 text-slate-800 shrink-0 stroke-[1.5]" />
        </div>

        {/* Warehouse B Card */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl flex items-center justify-between" id="wh-card-b">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-400"></span>
              <h3 className="text-sm font-semibold text-slate-200">Warehouse B (Logistics Hub)</h3>
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-500 font-mono block">CAPITAL LOCKED</span>
              <span className="text-xl font-mono font-bold text-white">${whBValue.toLocaleString()}</span>
            </div>
            <p className="text-[10px] text-slate-400 font-mono">Location: Tacoma Port Side | {warehouseBProducts.length} master SKUs</p>
          </div>
          <Warehouse className="w-10 h-10 text-slate-800 shrink-0 stroke-[1.5]" />
        </div>
      </div>

      {/* Operations sub-tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-800/80">
        <button
          onClick={() => setActiveSubTab("status")}
          className={`px-4 py-2.5 text-xs font-semibold transition-all border-b-2 ${activeSubTab === "status" ? "border-teal-500 text-teal-400" : "border-transparent text-slate-400 hover:text-slate-200"}`}
        >
          Warehouse Layouts
        </button>
        <button
          onClick={() => setActiveSubTab("transfer")}
          className={`px-4 py-2.5 text-xs font-semibold transition-all border-b-2 ${activeSubTab === "transfer" ? "border-teal-500 text-teal-400" : "border-transparent text-slate-400 hover:text-slate-200"}`}
        >
          Inter-Warehouse Transfer
        </button>
        <button
          onClick={() => setActiveSubTab("damage")}
          className={`px-4 py-2.5 text-xs font-semibold transition-all border-b-2 ${activeSubTab === "damage" ? "border-teal-500 text-teal-400" : "border-transparent text-slate-400 hover:text-slate-200"}`}
        >
          Damage & Expiry Disposals
        </button>
        <button
          onClick={() => setActiveSubTab("logs")}
          className={`px-4 py-2.5 text-xs font-semibold transition-all border-b-2 ${activeSubTab === "logs" ? "border-teal-500 text-teal-400" : "border-transparent text-slate-400 hover:text-slate-200"}`}
        >
          Stock Movement Logs
        </button>
      </div>

      {/* Sub-view: Warehouse Layouts */}
      {activeSubTab === "status" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Warehouse A List */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-1.5 border-b border-slate-800 pb-2">
              <MapPin className="w-4 h-4 text-teal-400" /> Stock Items in Warehouse A
            </h4>
            <div className="divide-y divide-slate-800/60 max-h-96 overflow-y-auto pr-1">
              {warehouseAProducts.map(p => (
                <div key={p.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-slate-300 block">{p.name}</span>
                    <span className="text-[10px] text-slate-500 font-mono">{p.sku} | Loc: {p.warehouseLocation}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-slate-200 block">{p.stock} {p.unit}</span>
                    <span className="text-[10px] text-slate-500 font-mono">Value: ${(p.stock * p.cost).toLocaleString()}</span>
                  </div>
                </div>
              ))}
              {warehouseAProducts.length === 0 && <p className="text-xs text-slate-500 py-12 text-center">No stock allocated to Warehouse A.</p>}
            </div>
          </div>

          {/* Warehouse B List */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-1.5 border-b border-slate-800 pb-2">
              <MapPin className="w-4 h-4 text-indigo-400" /> Stock Items in Warehouse B
            </h4>
            <div className="divide-y divide-slate-800/60 max-h-96 overflow-y-auto pr-1">
              {warehouseBProducts.map(p => (
                <div key={p.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-slate-300 block">{p.name}</span>
                    <span className="text-[10px] text-slate-500 font-mono">{p.sku} | Loc: {p.warehouseLocation}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-slate-200 block">{p.stock} {p.unit}</span>
                    <span className="text-[10px] text-slate-500 font-mono">Value: ${(p.stock * p.cost).toLocaleString()}</span>
                  </div>
                </div>
              ))}
              {warehouseBProducts.length === 0 && <p className="text-xs text-slate-500 py-12 text-center">No stock allocated to Warehouse B.</p>}
            </div>
          </div>
        </div>
      )}

      {/* Sub-view: Inter-Warehouse Transfer Form */}
      {activeSubTab === "transfer" && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-xl mx-auto">
          <div className="flex items-center space-x-2.5 mb-4 border-b border-slate-800 pb-3">
            <ArrowRightLeft className="w-5 h-5 text-teal-400" />
            <div>
              <h3 className="text-sm font-semibold text-slate-200">Reallocate Warehouse Inventory</h3>
              <p className="text-[11px] text-slate-400">Moves physical stock internally. This triggers real-time ledger write-ins.</p>
            </div>
          </div>

          <form onSubmit={handleTransferSubmit} className="space-y-4">
            {/* Select Product */}
            <div className="space-y-1">
              <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Select Item *</label>
              <select
                required
                value={transferProduct}
                onChange={(e) => setTransferProduct(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs text-slate-300 rounded px-3 py-2 focus:outline-none"
              >
                <option value="">-- Choose Product to Move --</option>
                {products.filter(p => p.stock > 0).map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({p.stock} in stock)</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Source Facility */}
              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Source Facility *</label>
                <select
                  value={sourceWh}
                  onChange={(e) => setSourceWh(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs text-slate-300 rounded px-3 py-2 focus:outline-none"
                >
                  <option value="Warehouse A (Main Tech)">Warehouse A (Main Tech)</option>
                  <option value="Warehouse B (Logistics Hub)">Warehouse B (Logistics Hub)</option>
                </select>
              </div>

              {/* Destination Facility */}
              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Destination Facility *</label>
                <select
                  value={destWh}
                  onChange={(e) => setDestWh(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs text-slate-300 rounded px-3 py-2 focus:outline-none"
                >
                  <option value="Warehouse B (Logistics Hub)">Warehouse B (Logistics Hub)</option>
                  <option value="Warehouse A (Main Tech)">Warehouse A (Main Tech)</option>
                </select>
              </div>

              {/* Transfer quantity */}
              <div className="space-y-1 col-span-2">
                <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Quantity to Transfer *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={transferQty}
                  onChange={(e) => setTransferQty(parseInt(e.target.value) || 1)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs text-slate-200 rounded px-3 py-2 focus:outline-none font-mono"
                />
              </div>

              {/* Reason */}
              <div className="space-y-1 col-span-2">
                <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Transfer Justification *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Fulfill upcoming Initech sale requirements"
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs text-slate-200 rounded px-3 py-2 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!["Super Admin", "Admin", "Warehouse Staff"].includes(currentUser.role)}
              className="w-full py-2.5 text-xs bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 font-bold rounded shadow-lg transition-all"
            >
              Confirm Inter-Facility Allocation
            </button>
          </form>
        </div>
      )}

      {/* Sub-view: Damage & Expiry Writedown Form */}
      {activeSubTab === "damage" && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-xl mx-auto">
          <div className="flex items-center space-x-2.5 mb-4 border-b border-slate-800 pb-3">
            <Trash2 className="w-5 h-5 text-rose-500" />
            <div>
              <h3 className="text-sm font-semibold text-slate-200">Record Defective Stock / Expirations</h3>
              <p className="text-[11px] text-slate-400">Writedown capital assets from inventory registries due to deterioration or expiration.</p>
            </div>
          </div>

          <form onSubmit={handleWritedownSubmit} className="space-y-4">
            {/* Select Product */}
            <div className="space-y-1">
              <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Select Degraded Item *</label>
              <select
                required
                value={writeProduct}
                onChange={(e) => setWriteProduct(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs text-slate-300 rounded px-3 py-2 focus:outline-none"
              >
                <option value="">-- Choose Product --</option>
                {products.filter(p => p.stock > 0).map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({p.stock} in stock)</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Writedown Type */}
              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Deterioration Type *</label>
                <select
                  value={writeType}
                  onChange={(e) => setWriteType(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs text-slate-300 rounded px-3 py-2 focus:outline-none font-semibold text-rose-400"
                >
                  <option value="DAMAGE">Physical Damage</option>
                  <option value="EXPIRED">Expired Shelf Life</option>
                </select>
              </div>

              {/* Quantity */}
              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Deduction Quantity *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={writeQty}
                  onChange={(e) => setWriteQty(parseInt(e.target.value) || 1)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs text-slate-200 rounded px-3 py-2 focus:outline-none font-mono"
                />
              </div>

              {/* Justification */}
              <div className="space-y-1 col-span-2">
                <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Waste Audit Reason *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. LCD monitor crack on forklift relocation, or Lithium paste past date"
                  value={writeReason}
                  onChange={(e) => setWriteReason(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs text-slate-200 rounded px-3 py-2 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!["Super Admin", "Admin", "Warehouse Staff", "Manager"].includes(currentUser.role)}
              className="w-full py-2.5 text-xs bg-rose-500 hover:bg-rose-400 disabled:opacity-40 text-slate-950 font-bold rounded shadow-lg transition-all"
            >
              Acknowledge Defective Asset Write-Off
            </button>
          </form>
        </div>
      )}

      {/* Sub-view: Historical Stock movements logs */}
      {activeSubTab === "logs" && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
          <div className="p-4 bg-slate-950/40 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-200">Historical Stock Movements Log</h3>
            <span className="text-[10px] font-mono text-slate-500">Live operational ledger</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/20 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                  <th className="p-3">ID</th>
                  <th className="p-3">Product</th>
                  <th className="p-3">Type</th>
                  <th className="p-3 text-right">Quantity</th>
                  <th className="p-3">Source → Destination</th>
                  <th className="p-3">Authorized By</th>
                  <th className="p-3">Reason</th>
                  <th className="p-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {stockMovements.map((m) => {
                  let badgeColor = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
                  if (["OUT", "DAMAGE", "EXPIRED"].includes(m.type)) {
                    badgeColor = "bg-rose-500/10 text-rose-400 border-rose-500/20";
                  } else if (m.type === "TRANSFER") {
                    badgeColor = "bg-indigo-500/10 text-indigo-400 border-indigo-500/20";
                  } else if (m.type === "ADJUSTMENT") {
                    badgeColor = "bg-yellow-500/10 text-yellow-500 border-yellow-500/20";
                  }

                  return (
                    <tr key={m.id} className="hover:bg-slate-950/10 transition-colors">
                      <td className="p-3 font-mono text-[10px] text-slate-500">{m.id}</td>
                      <td className="p-3 font-semibold text-slate-200">{m.productName}</td>
                      <td className="p-3">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${badgeColor}`}>
                          {m.type}
                        </span>
                      </td>
                      <td className="p-3 text-right font-mono font-semibold">{m.quantity}</td>
                      <td className="p-3 font-mono text-[10px] text-slate-400">
                        {m.sourceWarehouse} <span className="text-teal-500">→</span> {m.destinationWarehouse}
                      </td>
                      <td className="p-3 text-slate-400">{m.userName} <span className="text-[10px] text-slate-500 font-mono">({m.userId})</span></td>
                      <td className="p-3 text-slate-400 max-w-[150px] truncate" title={m.reason}>{m.reason}</td>
                      <td className="p-3 font-mono text-[10px] text-slate-500">{new Date(m.timestamp).toLocaleString()}</td>
                    </tr>
                  );
                })}
                {stockMovements.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-500">
                      No stock movements found in this session.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
