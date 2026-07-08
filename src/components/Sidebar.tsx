import { User, UserRole } from "../types";
import {
  LayoutDashboard,
  Boxes,
  Warehouse,
  ShoppingBag,
  Truck,
  TrendingUp,
  Workflow,
  History,
  ShieldCheck,
  LogOut,
  Users,
  Mail
} from "lucide-react";

interface SidebarProps {
  currentUser: User;
  onRoleChange: (role: UserRole) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  allUsers: User[];
  onLogout: () => void;
}

export default function Sidebar({
  currentUser,
  onRoleChange,
  activeTab,
  setActiveTab,
  allUsers,
  onLogout
}: SidebarProps) {
  // Navigation menu item configuration with access controls
  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.SALES_STAFF, UserRole.WAREHOUSE_STAFF, UserRole.PURCHASE_STAFF] },
    { id: "catalog", label: "Product Catalog", icon: Boxes, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.SALES_STAFF, UserRole.WAREHOUSE_STAFF, UserRole.PURCHASE_STAFF] },
    { id: "warehouses", label: "Multi-Warehouses", icon: Warehouse, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.WAREHOUSE_STAFF] },
    { id: "sales", label: "Point of Sale (POS)", icon: ShoppingBag, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.SALES_STAFF] },
    { id: "supply-chain", label: "Supply Chain", icon: Truck, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.PURCHASE_STAFF, UserRole.SUPPLIER] },
    { id: "ai-advisor", label: "AI BI & Insights", icon: TrendingUp, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER] },
    { id: "automation", label: "Workflow Automation", icon: Workflow, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER] },
    { id: "audit", label: "Audit Ledger", icon: History, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
    { id: "emails", label: "Email Gateway", icon: Mail, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER] }
  ];

  const visibleMenuItems = menuItems.filter(item => item.roles.includes(currentUser.role));

  return (
    <aside className="w-64 bg-slate-950/85 backdrop-blur-xl border-r border-slate-900/80 flex flex-col h-screen sticky top-0" id="erp-sidebar">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-800 flex items-center space-x-3">
        <div className="w-9 h-9 rounded-lg bg-teal-500 flex items-center justify-center shadow-lg shadow-teal-500/20">
          <ShieldCheck className="w-5 h-5 text-slate-950 stroke-[2.5]" />
        </div>
        <div>
          <h1 className="font-display font-bold text-lg tracking-tight text-white leading-none">InventoryAI</h1>
          <span className="text-[10px] text-teal-400 font-mono tracking-widest uppercase">Intelligent ERP</span>
        </div>
      </div>

      {/* User Information & Role Quick-Switcher */}
      <div className="p-4 border-b border-slate-800 bg-slate-950/40">
        <div className="flex items-center space-x-3 mb-3">
          <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-teal-400 font-display font-semibold">
            {currentUser.name.split(" ").map(n => n[0]).join("")}
          </div>
          <div className="overflow-hidden">
            <h4 className="text-sm font-medium text-slate-200 truncate">{currentUser.name}</h4>
            <p className="text-xs text-slate-400 truncate">{currentUser.email}</p>
          </div>
        </div>

        {/* Secure Authorized Role Badge */}
        <div className="space-y-1">
          <label className="text-[9px] font-mono uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <Users className="w-3 h-3 text-teal-500" /> Security Clearance
          </label>
          <div className="w-full text-center py-1.5 px-2 bg-teal-500/15 border border-teal-500/25 rounded text-teal-400 font-mono text-[11px] font-bold tracking-wider uppercase">
            {currentUser.role}
          </div>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto p-4 space-y-1">
        {visibleMenuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? "bg-teal-500 text-slate-950 shadow-md shadow-teal-500/10"
                  : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              }`}
              id={`nav-tab-${item.id}`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-slate-950" : "text-slate-400"}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Log Out Control */}
      <div className="p-4 border-t border-slate-900/80 bg-slate-950/40">
        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 text-xs font-mono tracking-wider uppercase text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/10 rounded py-2 transition-all cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 stroke-[2]" /> Log Out Session
        </button>
      </div>

      {/* Sidebar Footer */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/20 text-center">
        <div className="text-[10px] text-slate-500 font-mono flex items-center justify-center gap-1.5">
          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
          SYS_NODE: CLOUD_RUN
        </div>
      </div>
    </aside>
  );
}
