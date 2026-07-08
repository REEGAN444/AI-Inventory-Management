import React, { useState } from "react";
import { Product, Category, User } from "../types";
import {
  Search,
  Filter,
  Plus,
  Edit2,
  Trash2,
  AlertTriangle,
  QrCode,
  Barcode,
  FolderPlus,
  Info,
  Calendar,
  Layers,
  MapPin
} from "lucide-react";

interface ProductCatalogProps {
  products: Product[];
  categories: Category[];
  onAddProduct: (p: any) => void;
  onUpdateProduct: (id: string, updates: any) => void;
  onDeleteProduct: (id: string) => void;
  currentUser: User;
}

export default function ProductCatalog({
  products,
  categories,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  currentUser
}: ProductCatalogProps) {
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  // Modals state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [currentProduct, setCurrentProduct] = useState<Product | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    categoryId: "",
    brand: "",
    price: 0,
    cost: 0,
    stock: 0,
    minStock: 5,
    maxStock: 50,
    unit: "Units",
    expiryDate: "",
    batchNumber: "",
    warehouseLocation: "Warehouse A, Row 1",
    gstRate: 18,
    notes: ""
  });

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      categoryId: categories[0]?.id || "",
      brand: "",
      price: 0,
      cost: 0,
      stock: 0,
      minStock: 5,
      maxStock: 50,
      unit: "Units",
      expiryDate: "",
      batchNumber: "",
      warehouseLocation: "Warehouse A, Row 1",
      gstRate: 18,
      notes: ""
    });
  };

  const openAddModal = () => {
    resetForm();
    setAddModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setCurrentProduct(p);
    setFormData({
      name: p.name,
      description: p.description,
      categoryId: p.categoryId,
      brand: p.brand,
      price: p.price,
      cost: p.cost,
      stock: p.stock,
      minStock: p.minStock,
      maxStock: p.maxStock,
      unit: p.unit,
      expiryDate: p.expiryDate || "",
      batchNumber: p.batchNumber || "",
      warehouseLocation: p.warehouseLocation,
      gstRate: p.gstRate,
      notes: p.notes || ""
    });
    setEditModalOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (addModalOpen) {
      onAddProduct(formData);
      setAddModalOpen(false);
    } else if (editModalOpen && currentProduct) {
      onUpdateProduct(currentProduct.id, formData);
      setEditModalOpen(false);
    }
    resetForm();
  };

  // Filter products
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
                          p.sku.toLowerCase().includes(search.toLowerCase()) ||
                          p.brand.toLowerCase().includes(search.toLowerCase()) ||
                          p.barcode.includes(search);
    const matchesCat = selectedCat ? p.categoryId === selectedCat : true;
    const matchesStatus = selectedStatus ? p.status === selectedStatus : true;
    return matchesSearch && matchesCat && matchesStatus;
  });

  return (
    <div className="space-y-6" id="catalog-view">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold tracking-tight text-white">Central Product Catalog</h2>
          <p className="text-xs text-slate-400">Manage master items, generate barcodes, configure safety limits, and adjust tax brackets.</p>
        </div>
        {/* Only Admin/Super Admin/Manager can write */}
        {["Super Admin", "Admin", "Manager", "Purchase Staff"].includes(currentUser.role) && (
          <button
            onClick={openAddModal}
            className="flex items-center space-x-1.5 px-4 py-2 text-xs bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold rounded-lg transition-all self-start md:self-auto shadow-lg shadow-teal-500/10"
            id="btn-add-product"
          >
            <Plus className="w-4 h-4 text-slate-950 stroke-[2.5]" />
            <span>Add Product</span>
          </button>
        )}
      </div>

      {/* Catalog Filters Bar */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col md:flex-row items-center gap-3">
        {/* Search Input */}
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-2.5 w-4.5 h-4.5 text-slate-500" />
          <input
            type="text"
            placeholder="Search by SKU, Product Name, Brand or Barcode..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-teal-500 text-xs rounded-lg pl-10 pr-4 py-2.5 text-slate-200 placeholder-slate-500 focus:outline-none transition-colors"
          />
        </div>

        {/* Categories Select */}
        <div className="flex items-center space-x-2 w-full md:w-auto shrink-0">
          <Filter className="w-4 h-4 text-slate-500 hidden md:block" />
          <select
            value={selectedCat}
            onChange={(e) => setSelectedCat(e.target.value)}
            className="w-full md:w-40 bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-lg px-3 py-2.5 focus:outline-none focus:border-teal-500"
          >
            <option value="">All Categories</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        {/* Status Select */}
        <div className="w-full md:w-auto shrink-0">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full md:w-40 bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-lg px-3 py-2.5 focus:outline-none focus:border-teal-500"
          >
            <option value="">All Stock Status</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
            <option value="Damaged">Damaged</option>
            <option value="Expired">Expired</option>
          </select>
        </div>
      </div>

      {/* Products Enterprise Data Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl" id="catalog-table-container">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/40 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                <th className="p-4 font-semibold">Product & SKU</th>
                <th className="p-4 font-semibold">Category</th>
                <th className="p-4 font-semibold text-right">Cost / Retail</th>
                <th className="p-4 font-semibold text-center">Stock Level</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold">Barcode & Location</th>
                <th className="p-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredProducts.map((p) => {
                let statusColor = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
                if (p.status === "Out of Stock") statusColor = "bg-rose-500/10 text-rose-400 border-rose-500/20";
                else if (p.status === "Low Stock") statusColor = "bg-yellow-500/10 text-yellow-500 border-yellow-500/20 animate-pulse";
                else if (p.status === "Damaged") statusColor = "bg-amber-500/10 text-amber-500 border-amber-500/20";
                else if (p.status === "Expired") statusColor = "bg-orange-500/10 text-orange-400 border-orange-500/20";

                const category = categories.find(c => c.id === p.categoryId);

                return (
                  <tr key={p.id} className="hover:bg-slate-950/20 transition-colors text-xs text-slate-300" id={`prod-row-${p.id}`}>
                    {/* Name, SKU, and Brand */}
                    <td className="p-4">
                      <div className="flex items-center space-x-3">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt={p.name} referrerPolicy="no-referrer" className="w-10 h-10 rounded-md object-cover bg-slate-800 border border-slate-700/60" />
                        ) : (
                          <div className="w-10 h-10 rounded-md bg-slate-800 border border-slate-700/60 flex items-center justify-center font-bold text-slate-500">
                            {p.name.substring(0,2).toUpperCase()}
                          </div>
                        )}
                        <div className="overflow-hidden">
                          <span className="font-semibold text-slate-100 block truncate hover:text-teal-400 transition-colors cursor-pointer" title={p.name}>{p.name}</span>
                          <span className="text-[10px] text-slate-500 font-mono tracking-wide">{p.sku} | <span className="text-slate-400">{p.brand}</span></span>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="p-4 font-medium text-slate-400">
                      {category ? category.name : "Uncategorized"}
                    </td>

                    {/* Pricing */}
                    <td className="p-4 text-right font-mono">
                      <span className="text-slate-500 text-[10px] block">Cost: ${p.cost.toFixed(2)}</span>
                      <span className="text-teal-400 font-semibold block">Retail: ${p.price.toFixed(2)}</span>
                    </td>

                    {/* Stock level */}
                    <td className="p-4 text-center font-mono">
                      <span className="font-bold text-slate-200 block">{p.stock}</span>
                      <span className="text-[9px] text-slate-500 block">Min: {p.minStock} | Max: {p.maxStock}</span>
                    </td>

                    {/* Status */}
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${statusColor}`}>
                        {p.status}
                      </span>
                    </td>

                    {/* Barcode & Location */}
                    <td className="p-4 space-y-1">
                      {/* CSS Barcode illustration next to number */}
                      <div className="flex items-center space-x-2">
                        <div className="w-12 h-5 bg-slate-800 flex items-center justify-around px-0.5 border border-slate-700/60 overflow-hidden" title="Simulated Barcode Scanner Link">
                          <div className="w-[1px] h-4 bg-slate-300"></div>
                          <div className="w-[3px] h-4 bg-slate-300"></div>
                          <div className="w-[1px] h-4 bg-slate-300"></div>
                          <div className="w-[2px] h-4 bg-slate-300"></div>
                          <div className="w-[1px] h-4 bg-slate-300"></div>
                          <div className="w-[3px] h-4 bg-slate-300"></div>
                          <div className="w-[1px] h-4 bg-slate-300"></div>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono" title="Barcode ID">{p.barcode}</span>
                      </div>
                      <div className="flex items-center space-x-1 text-[10px] text-slate-500">
                        <MapPin className="w-3 h-3 text-slate-600" />
                        <span className="truncate max-w-[150px]">{p.warehouseLocation}</span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        {/* Edit Button */}
                        {["Super Admin", "Admin", "Manager", "Warehouse Staff"].includes(currentUser.role) ? (
                          <button
                            onClick={() => openEditModal(p)}
                            className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-teal-400 transition-all"
                            title="Edit Product Details"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button disabled className="p-1.5 opacity-30 text-slate-600" title="Permission Denied">
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Delete Button */}
                        {["Super Admin", "Admin"].includes(currentUser.role) ? (
                          <button
                            onClick={() => {
                              if (confirm(`Are you sure you want to completely delete ${p.name}?`)) {
                                onDeleteProduct(p.id);
                              }
                            }}
                            className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-rose-400 transition-all"
                            title="Delete SKU"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button disabled className="p-1.5 opacity-30 text-slate-600" title="Permission Denied">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500">
                    No products matching search criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Add / Edit Modal Overlay */}
      {(addModalOpen || editModalOpen) && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 bg-slate-950/40 flex items-center justify-between">
              <h3 className="text-base font-display font-semibold text-white">
                {addModalOpen ? "Register New Master SKU" : `Edit Catalog Item (${currentProduct?.sku})`}
              </h3>
              <button
                onClick={() => { setAddModalOpen(false); setEditModalOpen(false); }}
                className="text-slate-500 hover:text-slate-300 text-sm font-medium"
              >
                ✕ Close
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {/* Product Name */}
                <div className="col-span-2 space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs rounded px-3 py-2 text-slate-200 focus:outline-none"
                    placeholder="e.g. Dell 32-Inch Ultrawide Curved Monitor"
                  />
                </div>

                {/* Brand */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Brand *</label>
                  <input
                    type="text"
                    required
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs rounded px-3 py-2 text-slate-200 focus:outline-none"
                    placeholder="e.g. Dell"
                  />
                </div>

                {/* Category Selection */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Category *</label>
                  <select
                    value={formData.categoryId}
                    onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs rounded px-3 py-2 text-slate-300 focus:outline-none"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                {/* Cost Price */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Cost Price ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    min="0"
                    value={formData.cost}
                    onChange={(e) => setFormData({ ...formData, cost: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs rounded px-3 py-2 text-slate-200 focus:outline-none font-mono"
                  />
                </div>

                {/* Retail Price */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Retail Price ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    min="0"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs rounded px-3 py-2 text-slate-200 focus:outline-none font-mono"
                  />
                </div>

                {/* Stock Quantity */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Initial Stock Quantity *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs rounded px-3 py-2 text-slate-200 focus:outline-none font-mono"
                    disabled={editModalOpen} // Adjust stocks via physical verifications or transfers
                  />
                  {editModalOpen && <span className="text-[9px] text-slate-500 font-sans block">Use inventory views to adjust active quantities</span>}
                </div>

                {/* Unit of measure */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Unit of Measure</label>
                  <input
                    type="text"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs rounded px-3 py-2 text-slate-200 focus:outline-none"
                    placeholder="e.g. Units, Packs, Tubes"
                  />
                </div>

                {/* Safety Min stock */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Min Safety Limit *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.minStock}
                    onChange={(e) => setFormData({ ...formData, minStock: parseInt(e.target.value) || 1 })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs rounded px-3 py-2 text-slate-200 focus:outline-none font-mono"
                  />
                </div>

                {/* Max Restock target */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Max Capacity *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.maxStock}
                    onChange={(e) => setFormData({ ...formData, maxStock: parseInt(e.target.value) || 1 })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs rounded px-3 py-2 text-slate-200 focus:outline-none font-mono"
                  />
                </div>

                {/* Warehouse location */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Warehouse Location Slot *</label>
                  <input
                    type="text"
                    required
                    value={formData.warehouseLocation}
                    onChange={(e) => setFormData({ ...formData, warehouseLocation: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs rounded px-3 py-2 text-slate-200 focus:outline-none"
                    placeholder="e.g. Aisle B, Shelf 2, Bin 4"
                  />
                </div>

                {/* GST Tax Rate */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">GST / Tax Bracket (%) *</label>
                  <select
                    value={formData.gstRate}
                    onChange={(e) => setFormData({ ...formData, gstRate: parseInt(e.target.value) || 18 })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs rounded px-3 py-2 text-slate-300 focus:outline-none"
                  >
                    <option value="0">0% (Tax Exempt)</option>
                    <option value="5">5% (Essential Services)</option>
                    <option value="12">12% (Standard Low)</option>
                    <option value="18">18% (Standard General)</option>
                    <option value="28">28% (Luxuries / Tech Surcharges)</option>
                  </select>
                </div>

                {/* Expiry Date */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Expiry Date (If applicable)</label>
                  <input
                    type="date"
                    value={formData.expiryDate}
                    onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs rounded px-3 py-2 text-slate-300 focus:outline-none font-mono"
                  />
                </div>

                {/* Batch Number */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Batch Control Number</label>
                  <input
                    type="text"
                    value={formData.batchNumber}
                    onChange={(e) => setFormData({ ...formData, batchNumber: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs rounded px-3 py-2 text-slate-200 focus:outline-none font-mono"
                    placeholder="e.g. BATCH-2026-M4"
                  />
                </div>

                {/* Description */}
                <div className="col-span-2 space-y-1">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 text-xs rounded px-3 py-2 text-slate-200 focus:outline-none h-16 resize-none"
                    placeholder="Provide technical specifications and notes..."
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => { setAddModalOpen(false); setEditModalOpen(false); }}
                  className="px-4 py-2 text-xs bg-slate-950 border border-slate-800 hover:bg-slate-800 rounded font-medium text-slate-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold rounded transition-colors"
                  id="btn-save-product"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
