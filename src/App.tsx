import { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import Dashboard from "./components/Dashboard";
import ProductCatalog from "./components/ProductCatalog";
import WarehouseManager from "./components/WarehouseManager";
import SalesPOS from "./components/SalesPOS";
import SupplyChain from "./components/SupplyChain";
import AIAdvisor from "./components/AIAdvisor";
import AutomationHub from "./components/AutomationHub";
import AuditTrail from "./components/AuditTrail";
import AIChatAgent from "./components/AIChatAgent";
import EmailGateway from "./components/EmailGateway";
import LoginScreen from "./components/LoginScreen";
import { User, UserRole, Product, Category, Supplier, Customer, SalesOrder, PurchaseOrder, StockMovement, AuditLog, WorkflowLog, AppNotification, SystemSettings } from "./types";
import {
  Bell,
  Check,
  ShieldCheck,
  Cpu,
  RefreshCw,
  AlertTriangle,
  Flame,
  Clock,
  Sparkles
} from "lucide-react";
import { apiFetch } from "./lib/api";

export default function App() {
  const fetch = apiFetch;

  // Current active user & navigation states
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);

  // Core databases synchronized from server
  const [stats, setStats] = useState<any>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [salesOrders, setSalesOrders] = useState<SalesOrder[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [workflowLogs, setWorkflowLogs] = useState<WorkflowLog[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [mysqlStatus, setMysqlStatus] = useState<any>(null);

  // UI States
  const [showNotificationPanel, setShowNotificationPanel] = useState(false);

  // Synchronize ALL server-side state parameters
  const syncServerState = async () => {
    try {
      // 1. Core KPIs
      const statsRes = await fetch("/api/stats");
      const statsData = await statsRes.json();
      setStats(statsData);

      // 2. Products
      const prodRes = await fetch("/api/products");
      const prodData = await prodRes.json();
      setProducts(prodData);

      // 3. Categories
      const catRes = await fetch("/api/categories");
      const catData = await catRes.json();
      setCategories(catData);

      // 4. Suppliers
      const supRes = await fetch("/api/suppliers");
      const supData = await supRes.json();
      setSuppliers(supData);

      // 5. Customers
      const custRes = await fetch("/api/customers");
      const custData = await custRes.json();
      setCustomers(custData);

      // 6. Invoices / Sales
      const salesRes = await fetch("/api/sales");
      const salesData = await salesRes.json();
      setSalesOrders(salesData);

      // 7. Purchase orders
      const poRes = await fetch("/api/purchases");
      const poData = await poRes.json();
      setPurchaseOrders(poData);

      // 8. Physical movements
      const movRes = await fetch("/api/stock-movements");
      const movData = await movRes.json();
      setStockMovements(movData);

      // 9. Audit trails
      const auditRes = await fetch("/api/audit-logs");
      const auditData = await auditRes.json();
      setAuditLogs(auditData);

      // 10. Workflows
      const wfRes = await fetch("/api/workflows/history");
      const wfData = await wfRes.json();
      setWorkflowLogs(wfData);

      // 11. Alerts & Notifications
      const notRes = await fetch("/api/notifications");
      const notData = await notRes.json();
      setNotifications(notData);

      // 12. Preferences
      const setRes = await fetch("/api/settings");
      const setData = await setRes.json();
      setSettings(setData);

      // 13. Active Users (MySQL or local fallback)
      const usersRes = await fetch("/api/users");
      const usersData = await usersRes.json();
      setAllUsers(usersData);

      // 14. MySQL Storage Status
      const mysqlStatusRes = await fetch("/api/mysql-status");
      const mysqlStatusData = await mysqlStatusRes.json();
      setMysqlStatus(mysqlStatusData);

    } catch (err) {
      console.error("Failed to sync server ERP state: ", err);
    }
  };

  // Perform initial load & bootstrap default session
  useEffect(() => {
    const bootstrapSession = async () => {
      setLoading(true);
      const activeToken = localStorage.getItem("erp_token");
      if (activeToken) {
        try {
          // Verify session token against profile recovery route
          const meRes = await fetch("/api/auth/me");
          if (meRes.ok) {
            const meData = await meRes.json();
            if (meData.success && meData.user) {
              setCurrentUser(meData.user);
              await syncServerState();
              setLoading(false);
              return;
            }
          }
        } catch (err) {
          console.warn("MFA/Session validation error, directing to login portal:", err);
        }
      }
      
      // If no valid session token exists, pre-load global stats for UI background parameters
      try {
        const statsRes = await fetch("/api/stats");
        if (statsRes.ok) {
          const statsData = await statsRes.json();
          setStats(statsData);
        }
      } catch (err) {
        console.error("Initial metrics setup failed: ", err);
      }
      setLoading(false);
    };

    bootstrapSession();
  }, []);

  // Handle active user/role switcher
  const handleRoleChange = async (role: UserRole) => {
    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role })
      });
      const data = await response.json();
      if (data.user && data.token) {
        localStorage.setItem("erp_token", data.token);
        localStorage.setItem("erp_user_role", data.user.role);
        setCurrentUser(data.user);
        await syncServerState();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Terminate active secure user session
  const handleLogout = () => {
    localStorage.removeItem("erp_token");
    localStorage.removeItem("erp_user_role");
    setCurrentUser(null);
  };

  // MUTATION: Add Product
  const handleAddProduct = async (prodPayload: any) => {
    if (!currentUser) return;
    try {
      const response = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product: prodPayload, userId: currentUser.id })
      });
      const data = await response.json();
      if (data.success) {
        await syncServerState();
      } else {
        alert(`Failed to add product: ${data.message}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // MUTATION: Edit Product
  const handleUpdateProduct = async (id: string, updates: any) => {
    if (!currentUser) return;
    try {
      const response = await fetch(`/api/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates, userId: currentUser.id })
      });
      const data = await response.json();
      if (data.success) {
        await syncServerState();
      } else {
        alert(`Failed to update product: ${data.message}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // MUTATION: Delete Product SKU
  const handleDeleteProduct = async (id: string) => {
    if (!currentUser) return;
    try {
      const response = await fetch(`/api/products/${id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: currentUser.id })
      });
      const data = await response.json();
      if (data.success) {
        await syncServerState();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // MUTATION: POS checkout transaction
  const handlePOSCheckout = async (orderPayload: any) => {
    if (!currentUser) return;
    const response = await fetch("/api/sales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order: orderPayload, userId: currentUser.id })
    });
    const data = await response.json();
    if (data.success) {
      await syncServerState();
      return data.order;
    } else {
      throw new Error(data.message);
    }
  };

  // MUTATION: Create Restocking PO
  const handleCreatePO = async (poPayload: any) => {
    if (!currentUser) return;
    try {
      const response = await fetch("/api/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ po: poPayload, userId: currentUser.id })
      });
      const data = await response.json();
      if (data.success) {
        await syncServerState();
      } else {
        alert(`Failed to raise PO: ${data.message}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // MUTATION: Receive / Check-In PO Inventory
  const handleReceivePO = async (poId: string) => {
    if (!currentUser) return;
    try {
      const response = await fetch(`/api/purchases/${poId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Received", userId: currentUser.id })
      });
      const data = await response.json();
      if (data.success) {
        await syncServerState();
      } else {
        alert(`Failed to receive PO: ${data.message}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // MUTATION: Inter-Warehouse Transfer
  const handleTransferStock = async (productId: string, quantity: number, fromWh: string, toWh: string, reason: string) => {
    if (!currentUser) return;
    try {
      const response = await fetch("/api/inventory/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity, fromWarehouse: fromWh, toWarehouse: toWh, userId: currentUser.id, reason })
      });
      const data = await response.json();
      if (data.success) {
        await syncServerState();
      } else {
        alert(`Transfer failed: ${data.message}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // MUTATION: Record damage or expired write downs
  const handleWritedownStock = async (productId: string, quantity: number, type: "DAMAGE" | "EXPIRED", reason: string) => {
    if (!currentUser) return;
    try {
      const response = await fetch("/api/inventory/writedown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity, type, userId: currentUser.id, reason })
      });
      const data = await response.json();
      if (data.success) {
        await syncServerState();
      } else {
        alert(`Write-off failed: ${data.message}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // MUTATION: Trigger scheduled daily workflow routine
  const handleTriggerWorkflow = async (timeOfDay: "Morning" | "Afternoon" | "Evening") => {
    if (!currentUser) return;
    try {
      const response = await fetch("/api/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timeOfDay, userId: currentUser.id })
      });
      const data = await response.json();
      if (data.success) {
        await syncServerState();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // MUTATION: Clear active notifications
  const handleClearNotifications = async () => {
    try {
      const response = await fetch("/api/notifications/read-all", {
        method: "PUT"
      });
      const data = await response.json();
      if (data.success) {
        await syncServerState();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // UTILITY: Check tab safety / fallback if role restricted
  useEffect(() => {
    if (!currentUser) return;
    // Simple redirect helper
    const restrictedTabs: { [key: string]: string[] } = {
      "audit": [UserRole.SUPER_ADMIN, UserRole.ADMIN],
      "automation": [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER],
      "ai-advisor": [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER],
      "warehouses": [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.WAREHOUSE_STAFF],
      "sales": [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.SALES_STAFF],
      "supply-chain": [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.PURCHASE_STAFF, UserRole.SUPPLIER]
    };

    const allowedRoles = restrictedTabs[activeTab];
    if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
      setActiveTab("dashboard");
    }
  }, [currentUser, activeTab]);

  if (loading && !stats) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-400 space-y-4">
        <div className="w-10 h-10 border-4 border-teal-400 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-mono tracking-widest uppercase">Initializing InventoryAI Enterprise Suite...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginScreen 
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          syncServerState();
        }} 
      />
    );
  }

  const unreadAlerts = notifications.filter(n => !n.read);

  return (
    <div className="flex bg-slate-950 min-h-screen text-slate-100" id="erp-shell">
      {/* Swiss Modern Sidebar */}
      <Sidebar
        currentUser={currentUser}
        onRoleChange={handleRoleChange}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        allUsers={allUsers}
        onLogout={handleLogout}
      />

      {/* Main Panel Content Shell */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Global ERP Top Header */}
        <header className="h-16 border-b border-slate-800 bg-slate-900/40 backdrop-blur-md flex items-center justify-between px-8 shrink-0 z-10" id="erp-header">
          {/* Status block */}
          <div className="flex items-center space-x-3 text-xs">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="font-mono text-slate-400 uppercase tracking-wider font-semibold">UPLINK INTEGRATED</span>
            <span className="text-slate-600 font-mono">|</span>

            {/* MySQL Role-Based Authentication Status Indicator */}
            {mysqlStatus && (
              <>
                {mysqlStatus.connected ? (
                  <div className="flex items-center space-x-1.5 bg-teal-950/45 border border-teal-800/80 px-2 py-0.5 rounded text-[10px] text-teal-400 font-mono" id="mysql-badge-connected">
                    <div className="w-1.5 h-1.5 bg-teal-400 rounded-full animate-pulse" />
                    <span>MYSQL ACTIVE ({mysqlStatus.user}@{mysqlStatus.host}:{mysqlStatus.port})</span>
                  </div>
                ) : (
                  <div 
                    className="flex items-center space-x-1.5 bg-amber-950/45 border border-amber-900/50 px-2 py-0.5 rounded text-[10px] text-amber-400 font-mono cursor-help" 
                    id="mysql-badge-fallback"
                    title={`MySQL offline: ${mysqlStatus.error}. Using secure role auth fallback on port 3306.`}
                  >
                    <div className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
                    <span>MYSQL STORAGE: FALLBACK ACTIVE (PORT 3306)</span>
                  </div>
                )}
                <span className="text-slate-600 font-mono">|</span>
              </>
            )}

            <span className="text-slate-500 font-mono text-[11px] flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> UTC: {new Date().toISOString().substring(0, 10)}</span>
          </div>

          {/* Action Tools */}
          <div className="flex items-center space-x-4">
            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotificationPanel(!showNotificationPanel)}
                className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-all relative"
                title="System Notifications"
                id="btn-alerts-bell"
              >
                <Bell className="w-4.5 h-4.5" />
                {unreadAlerts.length > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full animate-bounce"></span>
                )}
              </button>

              {/* Push Alerts Notification Panel overlay dropdown */}
              {showNotificationPanel && (
                <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-4 z-50 space-y-3" id="alerts-dropdown-panel">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <h4 className="text-xs font-display font-bold text-slate-200">System Priority Alerts ({unreadAlerts.length})</h4>
                    {unreadAlerts.length > 0 && (
                      <button
                        onClick={handleClearNotifications}
                        className="text-[9px] text-teal-400 hover:text-teal-300 font-mono uppercase font-semibold"
                      >
                        Mark Read
                      </button>
                    )}
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                    {notifications.map((not) => (
                      <div
                        key={not.id}
                        className={`p-2.5 rounded-lg border text-[11px] leading-relaxed transition-all ${
                          not.read
                            ? "bg-slate-950/40 border-slate-900 text-slate-500"
                            : "bg-slate-950 border-slate-800/80 text-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between font-semibold mb-1">
                          <span className={`text-[9px] uppercase font-mono ${not.type === "CRITICAL" ? "text-rose-400" : "text-yellow-400"}`}>
                            {not.type} ALERT
                          </span>
                          <span className="text-[9px] text-slate-500 font-mono">
                            {new Date(not.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p>{not.message}</p>
                      </div>
                    ))}
                    {notifications.length === 0 && (
                      <p className="text-xs text-slate-500 text-center py-6">No pending system alerts.</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Current user role banner */}
            <div className="px-3 py-1 bg-slate-800 rounded-full border border-slate-700/60 text-[10px] font-mono text-slate-300 font-semibold flex items-center space-x-1.5">
              <Cpu className="w-3.5 h-3.5 text-teal-400" />
              <span>{currentUser.name}</span>
            </div>
          </div>
        </header>

        {/* View Routing Canvas */}
        <main className="flex-1 overflow-y-auto p-8 relative" id="erp-canvas">
          {activeTab === "dashboard" && (
            <Dashboard
              stats={stats}
              products={products}
              suppliers={suppliers}
              customers={customers}
              stockMovements={stockMovements}
              onRefresh={syncServerState}
            />
          )}

          {activeTab === "catalog" && (
            <ProductCatalog
              products={products}
              categories={categories}
              onAddProduct={handleAddProduct}
              onUpdateProduct={handleUpdateProduct}
              onDeleteProduct={handleDeleteProduct}
              currentUser={currentUser}
            />
          )}

          {activeTab === "warehouses" && (
            <WarehouseManager
              products={products}
              stockMovements={stockMovements}
              onTransfer={handleTransferStock}
              onWritedown={handleWritedownStock}
              currentUser={currentUser}
            />
          )}

          {activeTab === "sales" && (
            <SalesPOS
              products={products}
              customers={customers}
              onCheckout={handlePOSCheckout}
              currentUser={currentUser}
            />
          )}

          {activeTab === "supply-chain" && (
            <SupplyChain
              purchaseOrders={purchaseOrders}
              suppliers={suppliers}
              products={products}
              onCreatePO={handleCreatePO}
              onReceivePO={handleReceivePO}
              currentUser={currentUser}
            />
          )}

          {activeTab === "ai-advisor" && (
            <AIAdvisor
              suppliers={suppliers}
              products={products}
              currentUser={currentUser}
            />
          )}

          {activeTab === "automation" && (
            <AutomationHub
              workflowLogs={workflowLogs}
              onTriggerWorkflow={handleTriggerWorkflow}
              currentUser={currentUser}
            />
          )}

          {activeTab === "audit" && (
            <AuditTrail auditLogs={auditLogs} />
          )}

          {activeTab === "emails" && (
            <EmailGateway currentUser={currentUser} />
          )}
        </main>

        {/* Collapsible Persistent Gemini Copilot */}
        <AIChatAgent
          currentUser={currentUser}
          onRefreshData={syncServerState}
        />
      </div>
    </div>
  );
}
