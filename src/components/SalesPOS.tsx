import React, { useState } from "react";
import { Product, Customer, User } from "../types";
import {
  Search,
  ShoppingCart,
  Trash2,
  Receipt,
  UserCheck,
  CreditCard,
  Percent,
  CheckCircle,
  Clock,
  Printer,
  X,
  FileSpreadsheet,
  Download
} from "lucide-react";

interface SalesPOSProps {
  products: Product[];
  customers: Customer[];
  onCheckout: (order: {
    customerName: string;
    items: Array<{ productId: string; productName: string; quantity: number; price: number; total: number }>;
    taxAmount: number;
    discountAmount: number;
    grandTotal: number;
    paymentMethod: string;
  }) => any; // Returns the generated order object
  currentUser: User;
}

export default function SalesPOS({
  products,
  customers,
  onCheckout,
  currentUser
}: SalesPOSProps) {
  const [posSearch, setPosSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [paymentMethod, setPaymentMethod] = useState("Corporate Card");
  const [discountPercent, setDiscountPercent] = useState(0);

  // Cart state
  const [cart, setCart] = useState<Array<{ product: Product; quantity: number }>>([]);

  // Invoice display state
  const [showInvoice, setShowInvoice] = useState(false);
  const [lastInvoice, setLastInvoice] = useState<any>(null);

  const activeProducts = products.filter(p => p.status !== "Out of Stock" && p.stock > 0);
  const filteredProducts = activeProducts.filter(p =>
    p.name.toLowerCase().includes(posSearch.toLowerCase()) ||
    p.sku.toLowerCase().includes(posSearch.toLowerCase()) ||
    p.brand.toLowerCase().includes(posSearch.toLowerCase())
  );

  const addToCart = (product: Product) => {
    const existing = cart.find(item => item.product.id === product.id);
    if (existing) {
      if (existing.quantity >= product.stock) {
        alert(`Cannot add more. Warehouse stock is capped at ${product.stock} units.`);
        return;
      }
      setCart(cart.map(item =>
        item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
      ));
    } else {
      setCart([...cart, { product, quantity: 1 }]);
    }
  };

  const updateCartQty = (productId: string, qty: number) => {
    const item = cart.find(i => i.product.id === productId);
    if (!item) return;
    if (qty > item.product.stock) {
      alert(`Insufficient stock! Available: ${item.product.stock}`);
      return;
    }
    if (qty <= 0) {
      removeFromCart(productId);
    } else {
      setCart(cart.map(i => i.product.id === productId ? { ...i, quantity: qty } : i));
    }
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.product.id !== productId));
  };

  // Calculations
  const subtotal = cart.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);
  const gstTax = subtotal * 0.18; // 18% Standard GST
  const discountAmount = subtotal * (discountPercent / 100);
  const grandTotal = subtotal + gstTax - discountAmount;

  const handleCheckoutSubmit = async () => {
    if (cart.length === 0) {
      alert("Cart is empty! Select products to sell.");
      return;
    }

    const orderData = {
      customerName: selectedCustomer ? selectedCustomer.name : "Walk-in Retail Client",
      items: cart.map(item => ({
        productId: item.product.id,
        productName: item.product.name,
        quantity: item.quantity,
        price: item.product.price,
        total: item.product.price * item.quantity
      })),
      taxAmount: gstTax,
      discountAmount: discountAmount,
      grandTotal: grandTotal,
      paymentMethod: paymentMethod
    };

    try {
      const completedInvoice = await onCheckout(orderData);
      setLastInvoice(completedInvoice);
      setCart([]);
      setSelectedCustomer(null);
      setDiscountPercent(0);
      setShowInvoice(true);
    } catch (err: any) {
      alert(`Checkout failed: ${err.message}`);
    }
  };

  const downloadTextInvoice = (invoice: any) => {
    if (!invoice) return;
    const lines = [
      "==================================================",
      "             INVENTORYAI ERP CORP RECEIPT         ",
      "==================================================",
      `Invoice Number : ${invoice.invoiceNumber}`,
      `Date           : ${new Date(invoice.orderDate).toLocaleString()}`,
      `Cashier        : ${currentUser.name} (${currentUser.role})`,
      `Customer       : ${invoice.customerName}`,
      `Payment Method : ${invoice.paymentMethod}`,
      "--------------------------------------------------",
      "ITEMIZED BREAKDOWN:",
      "--------------------------------------------------"
    ];

    invoice.items.forEach((item: any) => {
      lines.push(`${item.productName.padEnd(30)} x${item.quantity.toString().padEnd(3)} $${item.total.toFixed(2)}`);
    });

    lines.push("--------------------------------------------------");
    const subtotal = invoice.grandTotal - invoice.taxAmount + invoice.discountAmount;
    lines.push(`Subtotal       : $${subtotal.toFixed(2)}`);
    lines.push(`GST (18.00%)   : $${invoice.taxAmount.toFixed(2)}`);
    if (invoice.discountAmount > 0) {
      lines.push(`Discount       : -$${invoice.discountAmount.toFixed(2)}`);
    }
    lines.push("--------------------------------------------------");
    lines.push(`GRAND TOTAL    : $${invoice.grandTotal.toFixed(2)}`);
    lines.push("================================================--");
    lines.push("Thank you for doing business with InventoryAI!");
    lines.push("================================================--");

    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `invoice-${invoice.invoiceNumber}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadCsvInvoice = (invoice: any) => {
    if (!invoice) return;
    const headers = ["Invoice Number", "Date", "Customer", "Product Name", "Quantity", "Unit Price", "Item Total", "Tax Amount", "Discount Amount", "Grand Total", "Payment Method"];
    const rows = invoice.items.map((item: any) => [
      invoice.invoiceNumber,
      new Date(invoice.orderDate).toLocaleString(),
      invoice.customerName,
      item.productName,
      item.quantity,
      item.price.toFixed(2),
      item.total.toFixed(2),
      invoice.taxAmount.toFixed(2),
      invoice.discountAmount.toFixed(2),
      invoice.grandTotal.toFixed(2),
      invoice.paymentMethod
    ]);

    const csvString = [headers.join(","), ...rows.map((r: any) => r.map((val: any) => `"${String(val).replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `invoice-${invoice.invoiceNumber}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="pos-view">
      {/* Products Selection Screen - Left 7 columns */}
      <div className="lg:col-span-7 space-y-4">
        {/* Search header */}
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-display font-semibold text-white">Point of Sale (POS) Cashier Terminal</h3>
            <span className="text-[10px] font-mono text-slate-500">Node: POS-TERM-01</span>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Quick search by product title, brand, or SKU code..."
              value={posSearch}
              onChange={(e) => setPosSearch(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs rounded-lg pl-9 pr-4 py-2 text-slate-200 placeholder-slate-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 overflow-y-auto max-h-[500px] pr-1">
          {filteredProducts.map((p) => (
            <div
              key={p.id}
              onClick={() => addToCart(p)}
              className="bg-slate-900 border border-slate-800 hover:border-teal-500/40 p-3 rounded-xl cursor-pointer hover:bg-slate-950/20 transition-all flex flex-col justify-between space-y-3 text-left"
              id={`pos-item-${p.id}`}
            >
              {/* Image / Icon */}
              <div className="w-full h-24 rounded-lg bg-slate-950 border border-slate-800/80 flex items-center justify-center overflow-hidden relative">
                {p.imageUrl ? (
                  <img src={p.imageUrl} alt={p.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                ) : (
                  <Receipt className="w-8 h-8 text-slate-700 stroke-[1.5]" />
                )}
                <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-slate-900/90 text-teal-400 border border-slate-800">
                  {p.stock} left
                </span>
              </div>

              {/* Title & SKU */}
              <div>
                <span className="text-slate-100 font-semibold text-xs block line-clamp-1" title={p.name}>{p.name}</span>
                <span className="text-[9px] text-slate-500 font-mono block">{p.brand} | {p.sku}</span>
              </div>

              {/* Price and Add button */}
              <div className="flex items-center justify-between pt-1 border-t border-slate-800/60">
                <span className="text-teal-400 font-mono font-bold text-xs">${p.price.toFixed(2)}</span>
                <span className="text-[10px] bg-teal-500/10 text-teal-400 font-semibold px-2 py-0.5 rounded hover:bg-teal-500 hover:text-slate-950 transition-colors">
                  Add +
                </span>
              </div>
            </div>
          ))}

          {filteredProducts.length === 0 && (
            <div className="col-span-full bg-slate-900 border border-slate-800 p-8 text-center rounded-xl text-slate-500 text-xs">
              No matching retail items in stock.
            </div>
          )}
        </div>
      </div>

      {/* Cart & Customer Terminal - Right 5 columns */}
      <div className="lg:col-span-5 space-y-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between h-full min-h-[500px]" id="pos-checkout-panel">
          <div>
            {/* Panel Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
              <div className="flex items-center space-x-2">
                <ShoppingCart className="w-4 h-4 text-teal-400" />
                <h4 className="text-xs font-mono uppercase tracking-wider text-slate-200">Receipt Cart ({cart.length} items)</h4>
              </div>
              <button
                onClick={() => setCart([])}
                className="text-[10px] text-slate-500 hover:text-slate-300 font-mono uppercase"
              >
                Clear Cart
              </button>
            </div>

            {/* Cart item rows */}
            <div className="space-y-2.5 overflow-y-auto max-h-[220px] mb-4 pr-1">
              {cart.map((item) => (
                <div key={item.product.id} className="flex items-center justify-between p-2 rounded bg-slate-950 border border-slate-800/40 text-xs">
                  <div className="truncate pr-2">
                    <span className="font-semibold text-slate-200 block truncate">{item.product.name}</span>
                    <span className="text-[10px] text-slate-500 font-mono">${item.product.price.toFixed(2)} each</span>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <input
                      type="number"
                      min="1"
                      max={item.product.stock}
                      value={item.quantity}
                      onChange={(e) => updateCartQty(item.product.id, parseInt(e.target.value) || 1)}
                      className="w-10 bg-slate-900 border border-slate-700 rounded text-center text-xs py-0.5 text-slate-200 font-mono focus:outline-none"
                    />
                    <button
                      onClick={() => removeFromCart(item.product.id)}
                      className="p-1 text-slate-500 hover:text-rose-400 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              {cart.length === 0 && (
                <div className="text-center py-12 space-y-2 text-slate-500 text-xs">
                  <ShoppingCart className="w-6 h-6 mx-auto stroke-[1.2] text-slate-700" />
                  <p>Fulfillment queue is empty.</p>
                </div>
              )}
            </div>

            {/* Customer Lookup Dropdown */}
            <div className="border-t border-slate-800 pt-3 space-y-1 mb-3">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">Select Customer Account</label>
              <select
                onChange={(e) => {
                  const cust = customers.find(c => c.id === e.target.value);
                  setSelectedCustomer(cust || null);
                }}
                value={selectedCustomer?.id || ""}
                className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded px-2.5 py-1.5 focus:outline-none focus:border-teal-500"
              >
                <option value="">-- Anonymous Walk-in Customer --</option>
                {customers.map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                ))}
              </select>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-1 mb-3">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">Payment Instrument</label>
              <div className="grid grid-cols-3 gap-2">
                {["Cash Ledger", "Corporate Card", "UPI / Bank Transfer"].map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`px-2 py-1.5 rounded text-[10px] font-semibold border text-center transition-all ${
                      paymentMethod === method
                        ? "bg-teal-500/10 text-teal-400 border-teal-500/30"
                        : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-300"
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            {/* Apply Discount Surcharges */}
            <div className="space-y-1 mb-4">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">Negotiated Discount</label>
              <div className="grid grid-cols-4 gap-2">
                {[0, 5, 10, 15].map((discount) => (
                  <button
                    key={discount}
                    type="button"
                    onClick={() => setDiscountPercent(discount)}
                    className={`px-2 py-1.5 rounded text-[10px] font-mono border text-center transition-all ${
                      discountPercent === discount
                        ? "bg-purple-500/10 text-purple-400 border-purple-500/30"
                        : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-300"
                    }`}
                  >
                    {discount}% Off
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Checkout Calculations */}
          <div className="border-t border-slate-800 pt-3 space-y-2 bg-slate-950/20 p-2.5 rounded-lg">
            <div className="flex justify-between text-[11px] text-slate-400 font-mono">
              <span>Items Total:</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-[11px] text-slate-400 font-mono">
              <span>GST Surcharge (18%):</span>
              <span>+${gstTax.toFixed(2)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[11px] text-purple-400 font-mono">
                <span>Promotional Discount:</span>
                <span>-${discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm text-white font-mono font-bold pt-1.5 border-t border-dashed border-slate-800">
              <span>Grand Total:</span>
              <span className="text-teal-400">${grandTotal.toFixed(2)}</span>
            </div>

            <button
              onClick={handleCheckoutSubmit}
              disabled={cart.length === 0}
              className="w-full mt-2 py-2.5 bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 font-bold text-xs rounded-lg shadow-lg shadow-teal-500/10 transition-colors flex items-center justify-center space-x-1.5"
              id="btn-pos-checkout"
            >
              <CheckCircle className="w-4 h-4 text-slate-950" />
              <span>Complete Transaction (Fulfill Order)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stunning printable ERP Invoice Modal */}
      {showInvoice && lastInvoice && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white text-slate-950 w-full max-w-lg rounded-xl shadow-2xl p-6 relative flex flex-col max-h-[90vh]">
            {/* Close Button */}
            <button
              onClick={() => setShowInvoice(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Print action bar */}
            <div className="flex items-center space-x-2 border-b border-slate-100 pb-3 mb-4 shrink-0">
              <button
                onClick={() => window.print()}
                className="flex items-center space-x-1 px-3 py-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Invoice</span>
              </button>
              <button
                onClick={() => downloadTextInvoice(lastInvoice)}
                className="flex items-center space-x-1 px-3 py-1 text-xs bg-teal-50 hover:bg-teal-100 text-teal-800 rounded transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Text Receipt</span>
              </button>
              <button
                onClick={() => downloadCsvInvoice(lastInvoice)}
                className="flex items-center space-x-1 px-3 py-1 text-xs bg-purple-50 hover:bg-purple-100 text-purple-800 rounded transition-colors"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Download CSV</span>
              </button>
              <span className="text-[10px] text-slate-400 font-mono">PDF & Data export ready</span>
            </div>

            {/* Invoice Body (Scrollable if very tall) */}
            <div className="flex-1 overflow-y-auto pr-1 text-left" id="tax-invoice-form">
              {/* Company Banner */}
              <div className="text-center space-y-1 pb-4 border-b border-slate-200">
                <h3 className="font-display font-bold text-lg tracking-tight text-slate-900">InventoryAI ERP Corp</h3>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Official Corporate Tax Invoice</p>
                <p className="text-[9px] text-slate-400">Tacoma Warehouse Hub, WA 98402 | Support: ops@inventory.ai</p>
              </div>

              {/* Invoice Metadata */}
              <div className="grid grid-cols-2 gap-4 text-[10px] text-slate-600 py-3 border-b border-slate-100">
                <div className="space-y-0.5">
                  <span className="text-slate-400 block font-mono uppercase text-[8px] tracking-wide">Invoice Number</span>
                  <span className="font-mono font-bold text-slate-800">{lastInvoice.invoiceNumber}</span>
                  <span className="text-slate-400 block font-mono uppercase text-[8px] tracking-wide mt-1">Transaction Timestamp</span>
                  <span className="font-mono">{new Date(lastInvoice.orderDate).toLocaleString()}</span>
                </div>
                <div className="space-y-0.5 text-right">
                  <span className="text-slate-400 block font-mono uppercase text-[8px] tracking-wide">Cashier ID</span>
                  <span className="font-mono">{currentUser.name} ({currentUser.role})</span>
                  <span className="text-slate-400 block font-mono uppercase text-[8px] tracking-wide mt-1">Billed Recipient</span>
                  <span className="font-semibold text-slate-800">{lastInvoice.customerName}</span>
                </div>
              </div>

              {/* Items Table */}
              <div className="py-3 border-b border-slate-200">
                <span className="text-slate-400 block font-mono uppercase text-[8px] tracking-wide mb-2">Itemized Breakdown</span>
                <div className="space-y-2">
                  {lastInvoice.items.map((item: any, idx: number) => (
                    <div key={idx} className="flex justify-between text-xs text-slate-800">
                      <div className="max-w-[250px] truncate">
                        <span className="font-semibold">{item.productName}</span>
                        <span className="text-[9px] text-slate-400 block">Qty: {item.quantity} x ${item.price.toFixed(2)}</span>
                      </div>
                      <span className="font-mono font-medium">${item.total.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Financial Totals */}
              <div className="py-3 space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between font-mono">
                  <span>Subtotal:</span>
                  <span>${(lastInvoice.grandTotal - lastInvoice.taxAmount + lastInvoice.discountAmount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-mono">
                  <span>GST Standard Tax (18.00%):</span>
                  <span>+${lastInvoice.taxAmount.toFixed(2)}</span>
                </div>
                {lastInvoice.discountAmount > 0 && (
                  <div className="flex justify-between text-purple-600 font-mono">
                    <span>Loyalty Discount:</span>
                    <span>-${lastInvoice.discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-mono text-sm font-bold text-slate-900 border-t border-slate-200 pt-1.5">
                  <span>Grand Total Paid:</span>
                  <span className="text-emerald-600">${lastInvoice.grandTotal.toFixed(2)}</span>
                </div>
              </div>

              {/* Terms */}
              <div className="text-center pt-4 text-[9px] text-slate-400 space-y-1.5 border-t border-dashed border-slate-200">
                <p className="font-medium text-slate-500">Method of Settlement: {lastInvoice.paymentMethod}</p>
                <p>Goods received in perfect order. This is a computer-generated tax document and requires no physical signature.</p>
                <p className="font-semibold text-slate-600 font-mono">Thank you for doing business with InventoryAI!</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
