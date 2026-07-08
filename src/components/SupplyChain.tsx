import React, { useState } from "react";
import { PurchaseOrder, Supplier, Product, User } from "../types";
import {
  Truck,
  Plus,
  Star,
  Clock,
  CheckCircle,
  FileText,
  AlertCircle,
  FolderOpen,
  Calendar,
  Layers,
  Sparkles
} from "lucide-react";

interface SupplyChainProps {
  purchaseOrders: PurchaseOrder[];
  suppliers: Supplier[];
  products: Product[];
  onCreatePO: (po: any) => void;
  onReceivePO: (poId: string) => void;
  currentUser: User;
}

export default function SupplyChain({
  purchaseOrders,
  suppliers,
  products,
  onCreatePO,
  onReceivePO,
  currentUser
}: SupplyChainProps) {
  const [activeTab, setActiveTab] = useState<"pos" | "suppliers">("pos");
  const [poModalOpen, setPoModalOpen] = useState(false);

  // Form State
  const [selectedSupplierId, setSelectedSupplierId] = useState("");
  const [poItems, setPoItems] = useState<Array<{ productId: string; quantity: number }>>([
    { productId: "", quantity: 10 }
  ]);
  const [expectedDate, setExpectedDate] = useState(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]);
  const [poNotes, setPoNotes] = useState("");

  const handleAddRow = () => {
    setPoItems([...poItems, { productId: "", quantity: 10 }]);
  };

  const handleRemoveRow = (idx: number) => {
    setPoItems(poItems.filter((_, i) => i !== idx));
  };

  const handleItemChange = (idx: number, field: string, val: any) => {
    setPoItems(poItems.map((item, i) => {
      if (i === idx) {
        return { ...item, [field]: val };
      }
      return item;
    }));
  };

  const handleCreatePOSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplierId || poItems.some(i => !i.productId || i.quantity <= 0)) {
      alert("Please ensure a valid supplier and item quantities.");
      return;
    }

    const supplier = suppliers.find(s => s.id === selectedSupplierId);
    if (!supplier) return;

    // Map items to detailed purchase rows
    const itemsDetailed = poItems.map(item => {
      const p = products.find(prod => prod.id === item.productId);
      if (!p) throw new Error("Product not found");
      return {
        productId: p.id,
        productName: p.name,
        sku: p.sku,
        cost: p.cost,
        quantity: item.quantity,
        total: p.cost * item.quantity
      };
    });

    const totalAmount = itemsDetailed.reduce((sum, item) => sum + item.total, 0);

    const poPayload = {
      supplierId: supplier.id,
      supplierName: supplier.name,
      items: itemsDetailed,
      totalAmount,
      status: "Draft",
      expectedDeliveryDate: new Date(expectedDate).toISOString(),
      notes: poNotes
    };

    onCreatePO(poPayload);
    setPoModalOpen(false);
    setSelectedSupplierId("");
    setPoItems([{ productId: "", quantity: 10 }]);
    setPoNotes("");
    alert("Purchase Order draft initialized successfully!");
  };

  return (
    <div className="space-y-6" id="supply-chain-view">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold tracking-tight text-white">Supply Chain & Procurement</h2>
          <p className="text-xs text-slate-400 font-sans">Draft vendor agreements, audit purchase lifecycle records, and receive bulk warehouse inbound transfers.</p>
        </div>
        <div className="flex items-center space-x-2">
          {["Super Admin", "Admin", "Manager", "Purchase Staff"].includes(currentUser.role) && (
            <button
              onClick={() => setPoModalOpen(true)}
              className="flex items-center space-x-1.5 px-4 py-2 text-xs bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold rounded-lg transition-colors self-start md:self-auto shadow-lg shadow-teal-500/10"
              id="btn-create-po"
            >
              <Plus className="w-4 h-4 text-slate-950 stroke-[2.5]" />
              <span>Raise Purchase Order (PO)</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-800">
        <button
          onClick={() => setActiveTab("pos")}
          className={`px-4 py-2.5 text-xs font-semibold transition-all border-b-2 ${activeTab === "pos" ? "border-teal-500 text-teal-400" : "border-transparent text-slate-400 hover:text-slate-200"}`}
        >
          Purchase Orders Ledger ({purchaseOrders.length})
        </button>
        <button
          onClick={() => setActiveTab("suppliers")}
          className={`px-4 py-2.5 text-xs font-semibold transition-all border-b-2 ${activeTab === "suppliers" ? "border-teal-500 text-teal-400" : "border-transparent text-slate-400 hover:text-slate-200"}`}
        >
          Vendor Profiles ({suppliers.length})
        </button>
      </div>

      {/* Subview: Purchase Orders List */}
      {activeTab === "pos" && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl" id="po-table-container">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/40 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                  <th className="p-4">PO Number</th>
                  <th className="p-4">Vendor Partner</th>
                  <th className="p-4">Procurement Items</th>
                  <th className="p-4 text-right">Commitment Cost</th>
                  <th className="p-4 text-center">Fulfillment Status</th>
                  <th className="p-4 text-center">Expected Arrival</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-300">
                {purchaseOrders.map((po) => {
                  let statusBadge = "bg-slate-500/10 text-slate-400 border-slate-500/20";
                  if (po.status === "Ordered" || po.status === "Pending Approval") {
                    statusBadge = "bg-sky-500/10 text-sky-400 border-sky-500/20 animate-pulse";
                  } else if (po.status === "Received") {
                    statusBadge = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
                  }

                  return (
                    <tr key={po.id} className="hover:bg-slate-950/20 transition-colors" id={`po-row-${po.poNumber}`}>
                      {/* PO Number */}
                      <td className="p-4">
                        <div className="flex items-center space-x-2">
                          <FileText className="w-4 h-4 text-slate-500" />
                          <span className="font-mono font-bold text-white block">{po.poNumber}</span>
                        </div>
                      </td>

                      {/* Supplier */}
                      <td className="p-4 font-semibold text-slate-200">
                        {po.supplierName}
                      </td>

                      {/* Items */}
                      <td className="p-4">
                        <div className="space-y-0.5">
                          {po.items.map((item, idx) => (
                            <div key={idx} className="text-slate-400 text-[10px] truncate max-w-[200px]">
                              {item.productName} <span className="text-slate-500 font-mono">({item.quantity} {products.find(p=>p.id===item.productId)?.unit || "units"})</span>
                            </div>
                          ))}
                        </div>
                      </td>

                      {/* Amount */}
                      <td className="p-4 text-right font-mono font-bold text-teal-400">
                        ${po.totalAmount.toLocaleString()}
                      </td>

                      {/* Status */}
                      <td className="p-4 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${statusBadge}`}>
                          {po.status}
                        </span>
                      </td>

                      {/* Expected Date */}
                      <td className="p-4 text-center text-slate-400 font-mono">
                        {new Date(po.expectedDeliveryDate).toLocaleDateString()}
                      </td>

                      {/* Actions */}
                      <td className="p-4 text-right">
                        {(po.status === "Ordered" || po.status === "Pending Approval") ? (
                          <button
                            onClick={() => {
                              if (confirm("Confirm reception of ALL items in this PO? Quantities will be immediately added to physical stock.")) {
                                onReceivePO(po.id);
                              }
                            }}
                            disabled={!["Super Admin", "Admin", "Warehouse Staff", "Manager"].includes(currentUser.role)}
                            className="px-2.5 py-1 text-[10px] bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold rounded shadow transition-colors"
                          >
                            Receive Bulk Stock
                          </button>
                        ) : po.status === "Draft" ? (
                          <div className="text-xs text-slate-500 italic">Awaiting AI/Manager Approval</div>
                        ) : (
                          <div className="flex items-center justify-end text-emerald-400 space-x-1 font-semibold text-[10px] font-mono">
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>Received & Audited</span>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Subview: Suppliers Performance Grid */}
      {activeTab === "suppliers" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" id="suppliers-list">
          {suppliers.map((s) => (
            <div key={s.id} className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col justify-between space-y-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-white">{s.name}</h4>
                  <span className="text-[10px] font-mono text-slate-500 uppercase">{s.id}</span>
                </div>
                <p className="text-xs text-slate-400">{s.contactName} | {s.email}</p>
                <p className="text-[10px] text-slate-500">{s.phone} | {s.address}</p>
              </div>

              {/* Vendor rating metrics */}
              <div className="border-t border-slate-800/80 pt-3 flex items-center justify-between text-xs">
                <span className="text-slate-500">Service Rating:</span>
                <div className="flex items-center space-x-1">
                  <span className="text-amber-500 font-bold font-mono">{s.rating.toFixed(1)}</span>
                  <div className="flex text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`w-3 h-3 ${i < Math.floor(s.rating) ? "fill-amber-500" : "text-slate-600"}`} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Raised PO Draft modal form */}
      {poModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-xl rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-800 bg-slate-950/40 flex items-center justify-between">
              <h3 className="text-base font-display font-semibold text-white">Create Procurement Purchase Order</h3>
              <button onClick={() => setPoModalOpen(false)} className="text-slate-500 hover:text-slate-300 text-sm">✕ Close</button>
            </div>

            <form onSubmit={handleCreatePOSubmit} className="p-6 space-y-4 overflow-y-auto">
              {/* Vendor */}
              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Select Supplier *</label>
                <select
                  required
                  value={selectedSupplierId}
                  onChange={(e) => setSelectedSupplierId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs text-slate-300 rounded px-3 py-2"
                >
                  <option value="">-- Choose Vendor Partner --</option>
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.name} (Rating: {s.rating.toFixed(1)} ★)</option>
                  ))}
                </select>
              </div>

              {/* Items list rows */}
              <div className="space-y-2 border-y border-slate-800/80 py-3">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Restocking Items *</label>
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="text-[10px] text-teal-400 hover:text-teal-300 underline"
                  >
                    + Add Item Row
                  </button>
                </div>

                <div className="space-y-2">
                  {poItems.map((item, idx) => (
                    <div key={idx} className="flex items-center space-x-2">
                      <select
                        required
                        value={item.productId}
                        onChange={(e) => handleItemChange(idx, "productId", e.target.value)}
                        className="flex-1 bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded px-2 py-1.5 focus:outline-none"
                      >
                        <option value="">-- Select SKU --</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>{p.name} (${p.cost.toFixed(2)} cost)</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        required
                        value={item.quantity}
                        onChange={(e) => handleItemChange(idx, "quantity", parseInt(e.target.value) || 1)}
                        className="w-16 bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded px-2 py-1.5 focus:outline-none text-center font-mono"
                      />
                      {poItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(idx)}
                          className="text-slate-500 hover:text-rose-400 text-xs px-1"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* expected date */}
              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Target Inbound Delivery Date *</label>
                <input
                  type="date"
                  required
                  value={expectedDate}
                  onChange={(e) => setExpectedDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded px-3 py-2 font-mono"
                />
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Special Notes & Instructions</label>
                <textarea
                  value={poNotes}
                  onChange={(e) => setPoNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded px-3 py-2 h-14 resize-none"
                  placeholder="Provide shipping instructions, port gates, or pricing specifications..."
                />
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setPoModalOpen(false)}
                  className="px-4 py-2 text-xs bg-slate-950 border border-slate-800 rounded text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold rounded"
                >
                  Initialize Draft PO
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
