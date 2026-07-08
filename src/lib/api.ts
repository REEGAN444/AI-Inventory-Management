import {
  mockUsers,
  mockCategories,
  mockSuppliers,
  mockCustomers,
  mockProducts,
  mockSalesOrders,
  mockPurchaseOrders,
  mockNotifications,
  mockAuditLogs,
  defaultSettings
} from "../data/mockData";
import { User, UserRole, Product, SalesOrder, PurchaseOrder, AppNotification, AuditLog, Category, Supplier, Customer } from "../types";

// Local storage key-value simulation state helpers
function getStored<T>(key: string, initial: T): T {
  const val = localStorage.getItem(key);
  if (!val) {
    localStorage.setItem(key, JSON.stringify(initial));
    return initial;
  }
  try {
    return JSON.parse(val);
  } catch (e) {
    return initial;
  }
}

function setStored<T>(key: string, data: T) {
  localStorage.setItem(key, JSON.stringify(data));
}

function jsonResponse(data: any, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

export async function apiFetch(url: string | URL, options: RequestInit = {}): Promise<Response> {
  const token = localStorage.getItem("erp_token");
  const mergedHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token ? { "Authorization": `Bearer ${token}` } : {}),
  };
  
  if (options.headers) {
    if (options.headers instanceof Headers) {
      options.headers.forEach((value, key) => {
        mergedHeaders[key] = value;
      });
    } else if (Array.isArray(options.headers)) {
      options.headers.forEach(([key, value]) => {
        mergedHeaders[key] = value;
      });
    } else {
      Object.assign(mergedHeaders, options.headers);
    }
  }

  const urlStr = typeof url === "string" ? url : url.toString();
  const pathname = urlStr.split("?")[0];

  // Detect serverless deployment fallback (Vercel, Netlify, static hosts or local disconnects)
  let useSimulation = localStorage.getItem("use_client_simulation") === "true" ||
                      window.location.hostname.includes("vercel.app") ||
                      window.location.hostname.includes("netlify.app") ||
                      window.location.hostname.includes("github.io");

  if (!useSimulation) {
    try {
      const res = await fetch(url, { ...options, headers: mergedHeaders });
      const contentType = res.headers.get("content-type") || "";
      if (res.status === 404 && (!contentType.includes("application/json"))) {
        console.warn("API returned static 404 HTML. Activating client-side simulation fallback!");
        localStorage.setItem("use_client_simulation", "true");
        useSimulation = true;
      } else {
        return res;
      }
    } catch (err) {
      console.warn("API server connection failed. Activating client-side simulation fallback!", err);
      localStorage.setItem("use_client_simulation", "true");
      useSimulation = true;
    }
  }

  // --- CLIENT-SIDE REST ENDPOINT SIMULATOR ---
  if (useSimulation) {
    console.log(`[SIMULATED API] ${options.method || "GET"} ${pathname}`);

    // Decode or simulate active user
    let activeUser: User = mockUsers[5]; // Default to REEGAN Super Admin
    const authHeader = mergedHeaders["Authorization"] || "";
    if (authHeader.startsWith("Bearer ")) {
      try {
        const tokenPayload = JSON.parse(atob(authHeader.substring(7)));
        const simUsers = getStored("sim_users", mockUsers);
        const found = simUsers.find(u => u.id === tokenPayload.userId);
        if (found) activeUser = found;
      } catch (e) {}
    }

    // 1. Authentication Endpoints
    if (pathname === "/api/auth/login" && options.method === "POST") {
      const body = JSON.parse(options.body as string || "{}");
      const { email, password, role } = body;
      const simUsers = getStored("sim_users", mockUsers);
      
      let user = null;
      if (email) {
        const localPasswords: Record<string, string> = {
          "reeganrock81@gmail.com": "12341234",
          "sarah.admin@inventoryai.com": "sarah123",
          "david.mgr@inventoryai.com": "david123",
          "alex.sales@inventoryai.com": "alex123",
          "elena.wh@inventoryai.com": "elena123",
          "marcus.pur@inventoryai.com": "marcus123"
        };
        const found = simUsers.find(u => u.email === email);
        if (found && localPasswords[email] === password) {
          user = found;
        }
      } else if (role) {
        user = simUsers.find(u => u.role === role) || simUsers[0];
      }

      if (!user) {
        return jsonResponse({ success: false, message: "Invalid email, password, or security profile pairing." }, 401);
      }

      const tokenStr = btoa(JSON.stringify({
        userId: user.id,
        role: user.role,
        email: user.email,
        exp: Date.now() + 24 * 3600 * 1000
      }));

      // Write audit log
      const simAuditLogs = getStored("sim_audit_logs", mockAuditLogs);
      simAuditLogs.unshift({
        id: "AUD" + String(simAuditLogs.length + 1).padStart(3, "0"),
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        action: "User Login",
        details: `Authenticated as ${user.name} (${user.role}) [Storage: Client-Side Simulation Fallback]`,
        ipAddress: "127.0.0.1",
        timestamp: new Date().toISOString()
      });
      setStored("sim_audit_logs", simAuditLogs);

      return jsonResponse({ success: true, user, token: tokenStr, mysqlUsed: false });
    }

    if (pathname === "/api/auth/me" && options.method === "GET") {
      return jsonResponse({ success: true, user: activeUser });
    }

    // 2. Dashboard KPIs
    if (pathname === "/api/stats" && options.method === "GET") {
      const simProducts = getStored("sim_products", mockProducts);
      const simSales = getStored("sim_sales", mockSalesOrders);
      const simPurchases = getStored("sim_purchases", mockPurchaseOrders);
      const simMovements = getStored("sim_stock_movements", []);
      
      const totalValue = simProducts.reduce((sum, p) => sum + (p.price * p.stock), 0);
      const lowStockCount = simProducts.filter(p => p.stock <= p.minStock).length;
      const dailyRevenue = simSales.reduce((sum, s) => sum + s.grandTotal, 0);
      const openOrdersCount = simPurchases.filter(p => p.status === "Pending Approval" || p.status === "Draft").length;

      const categoryCounts: Record<string, number> = {};
      const simCategories = getStored("sim_categories", mockCategories);
      simCategories.forEach(c => {
        categoryCounts[c.name] = simProducts.filter(p => p.categoryId === c.id).length;
      });

      return jsonResponse({
        totalValue,
        lowStockCount,
        dailyRevenue,
        openOrdersCount,
        categoryCounts,
        stockMovements: simMovements.slice(0, 10)
      });
    }

    // 3. Products Endpoints
    if (pathname === "/api/products") {
      if (options.method === "POST") {
        const simProducts = getStored("sim_products", mockProducts);
        const body = JSON.parse(options.body as string || "{}");
        const p = body.product;
        const userId = body.userId || activeUser.id;
        
        const id = "PROD" + String(simProducts.length + 1).padStart(2, "0");
        const simCategories = getStored("sim_categories", mockCategories);
        const category = simCategories.find(c => c.id === p.categoryId);
        const catCode = category ? category.code : "GEN";
        const sku = `${catCode}-${p.brand.substring(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
        const barcode = String(Math.floor(100000000000 + Math.random() * 900000000000));
        const qrCode = `QR_${sku}`;

        let status: Product["status"] = "In Stock";
        if (p.stock === 0) status = "Out of Stock";
        else if (p.stock <= p.minStock) status = "Low Stock";

        const newProduct: Product = {
          ...p,
          id,
          sku,
          barcode,
          qrCode,
          status
        };

        simProducts.push(newProduct);
        setStored("sim_products", simProducts);

        // Movement
        const simMovements = getStored("sim_stock_movements", []);
        simMovements.unshift({
          id: "SM" + String(simMovements.length + 1).padStart(3, "0"),
          productId: id,
          productName: p.name,
          type: "IN",
          quantity: p.stock,
          sourceWarehouse: "Opening Stock",
          destinationWarehouse: p.warehouseLocation,
          userId,
          userName: activeUser.name,
          timestamp: new Date().toISOString(),
          reason: "Initial product setup stock"
        });
        setStored("sim_stock_movements", simMovements);

        // Audit
        const simAuditLogs = getStored("sim_audit_logs", mockAuditLogs);
        simAuditLogs.unshift({
          id: "AUD" + String(simAuditLogs.length + 1).padStart(3, "0"),
          userId,
          userName: activeUser.name,
          userRole: activeUser.role,
          action: "Add Product",
          details: `Created product ${p.name} (SKU: ${sku})`,
          ipAddress: "127.0.0.1",
          timestamp: new Date().toISOString()
        });
        setStored("sim_audit_logs", simAuditLogs);

        return jsonResponse({ success: true, product: newProduct });
      }
      return jsonResponse(getStored("sim_products", mockProducts));
    }

    if (pathname.startsWith("/api/products/")) {
      const id = pathname.substring("/api/products/".length);
      const simProducts = getStored("sim_products", mockProducts);
      const idx = simProducts.findIndex(p => p.id === id);
      
      if (idx === -1) {
        return jsonResponse({ success: false, message: "Product not found" }, 404);
      }

      if (options.method === "DELETE") {
        const p = simProducts[idx];
        simProducts.splice(idx, 1);
        setStored("sim_products", simProducts);

        // Audit
        const simAuditLogs = getStored("sim_audit_logs", mockAuditLogs);
        simAuditLogs.unshift({
          id: "AUD" + String(simAuditLogs.length + 1).padStart(3, "0"),
          userId: activeUser.id,
          userName: activeUser.name,
          userRole: activeUser.role,
          action: "Delete Product",
          details: `Removed product ${p.name} (${p.sku})`,
          ipAddress: "127.0.0.1",
          timestamp: new Date().toISOString()
        });
        setStored("sim_audit_logs", simAuditLogs);

        return jsonResponse({ success: true });
      }

      if (options.method === "PUT") {
        const body = JSON.parse(options.body as string || "{}");
        const updates = body.updates || {};
        const userId = body.userId || activeUser.id;

        const oldProduct = simProducts[idx];
        const updatedProduct = { ...oldProduct, ...updates };

        if (updatedProduct.stock === 0) updatedProduct.status = "Out of Stock";
        else if (updatedProduct.stock <= updatedProduct.minStock) updatedProduct.status = "Low Stock";
        else updatedProduct.status = "In Stock";

        simProducts[idx] = updatedProduct;
        setStored("sim_products", simProducts);

        if (updates.stock !== undefined && updates.stock !== oldProduct.stock) {
          const diff = updates.stock - oldProduct.stock;
          const simMovements = getStored("sim_stock_movements", []);
          simMovements.unshift({
            id: "SM" + String(simMovements.length + 1).padStart(3, "0"),
            productId: id,
            productName: updatedProduct.name,
            type: "ADJUSTMENT",
            quantity: Math.abs(diff),
            sourceWarehouse: diff > 0 ? "Adjustment Entry" : updatedProduct.warehouseLocation,
            destinationWarehouse: diff > 0 ? updatedProduct.warehouseLocation : "Write Off",
            userId,
            userName: activeUser.name,
            timestamp: new Date().toISOString(),
            reason: "Manual stock level edit in catalog"
          });
          setStored("sim_stock_movements", simMovements);
        }

        // Audit
        const simAuditLogs = getStored("sim_audit_logs", mockAuditLogs);
        simAuditLogs.unshift({
          id: "AUD" + String(simAuditLogs.length + 1).padStart(3, "0"),
          userId,
          userName: activeUser.name,
          userRole: activeUser.role,
          action: "Update Product",
          details: `Updated product ${updatedProduct.name} (${updatedProduct.sku})`,
          ipAddress: "127.0.0.1",
          timestamp: new Date().toISOString()
        });
        setStored("sim_audit_logs", simAuditLogs);

        return jsonResponse({ success: true, product: updatedProduct });
      }
    }

    // 4. Auxiliary Setup Lists
    if (pathname === "/api/categories" && options.method === "GET") {
      return jsonResponse(getStored("sim_categories", mockCategories));
    }
    if (pathname === "/api/suppliers" && options.method === "GET") {
      return jsonResponse(getStored("sim_suppliers", mockSuppliers));
    }
    if (pathname === "/api/customers" && options.method === "GET") {
      return jsonResponse(getStored("sim_customers", mockCustomers));
    }

    // 5. Sales Orders (Checkouts)
    if (pathname === "/api/sales") {
      if (options.method === "POST") {
        const body = JSON.parse(options.body as string || "{}");
        const order = body.order;
        const userId = body.userId || activeUser.id;

        const simSales = getStored("sim_sales", mockSalesOrders);
        const simProducts = getStored("sim_products", mockProducts);

        for (const item of order.items) {
          const prod = simProducts.find(p => p.id === item.productId);
          if (!prod) return jsonResponse({ success: false, message: `Product ${item.productName} not found` }, 400);
          if (prod.stock < item.quantity) {
            return jsonResponse({ success: false, message: `Insufficient stock for ${prod.name}` }, 400);
          }
        }

        const simMovements = getStored("sim_stock_movements", []);
        for (const item of order.items) {
          const pIdx = simProducts.findIndex(p => p.id === item.productId);
          const prod = simProducts[pIdx];
          prod.stock -= item.quantity;
          if (prod.stock === 0) prod.status = "Out of Stock";
          else if (prod.stock <= prod.minStock) prod.status = "Low Stock";
          simProducts[pIdx] = prod;

          simMovements.unshift({
            id: "SM" + String(simMovements.length + 1).padStart(3, "0"),
            productId: prod.id,
            productName: prod.name,
            type: "OUT",
            quantity: item.quantity,
            sourceWarehouse: prod.warehouseLocation,
            destinationWarehouse: `Customer Delivery (${order.customerName || "Walk-In"})`,
            userId,
            userName: activeUser.name,
            timestamp: new Date().toISOString(),
            reason: `Sales Order Retail Billing`
          });
        }
        setStored("sim_products", simProducts);
        setStored("sim_stock_movements", simMovements);

        const id = "SO" + String(simSales.length + 1).padStart(3, "0");
        const invoiceNumber = "INV-2026-" + String(simSales.length + 1).padStart(4, "0");
        const newOrder: SalesOrder = {
          ...order,
          id,
          invoiceNumber,
          timestamp: new Date().toISOString(),
          salesPersonId: userId,
          salesPersonName: activeUser.name,
          status: "Paid"
        };
        simSales.unshift(newOrder);
        setStored("sim_sales", simSales);

        // Audit
        const simAuditLogs = getStored("sim_audit_logs", mockAuditLogs);
        simAuditLogs.unshift({
          id: "AUD" + String(simAuditLogs.length + 1).padStart(3, "0"),
          userId,
          userName: activeUser.name,
          userRole: activeUser.role,
          action: "Process Sales",
          details: `Created sales invoice ${invoiceNumber} total $${order.totalAmount}`,
          ipAddress: "127.0.0.1",
          timestamp: new Date().toISOString()
        });
        setStored("sim_audit_logs", simAuditLogs);

        return jsonResponse({ success: true, order: newOrder });
      }
      return jsonResponse(getStored("sim_sales", mockSalesOrders));
    }

    // 6. Procurement & Status Edits
    if (pathname === "/api/purchases") {
      if (options.method === "POST") {
        const body = JSON.parse(options.body as string || "{}");
        const order = body.order;
        const simPurchases = getStored("sim_purchases", mockPurchaseOrders);
        
        const id = "PO" + String(simPurchases.length + 1).padStart(3, "0");
        const poNumber = "PO-2026-" + String(simPurchases.length + 1).padStart(4, "0");
        const newPO: PurchaseOrder = {
          ...order,
          id,
          poNumber,
          orderDate: new Date().toISOString(),
          status: "Draft",
          paymentStatus: "Unpaid"
        };

        simPurchases.unshift(newPO);
        setStored("sim_purchases", simPurchases);

        // Audit
        const simAuditLogs = getStored("sim_audit_logs", mockAuditLogs);
        simAuditLogs.unshift({
          id: "AUD" + String(simAuditLogs.length + 1).padStart(3, "0"),
          userId: activeUser.id,
          userName: activeUser.name,
          userRole: activeUser.role,
          action: "Create Purchase Order",
          details: `Created Purchase Order ${poNumber} to supplier ${order.supplierName}`,
          ipAddress: "127.0.0.1",
          timestamp: new Date().toISOString()
        });
        setStored("sim_audit_logs", simAuditLogs);

        return jsonResponse({ success: true, order: newPO });
      }
      return jsonResponse(getStored("sim_purchases", mockPurchaseOrders));
    }

    if (pathname.startsWith("/api/purchases/") && pathname.endsWith("/status") && options.method === "PUT") {
      const parts = pathname.split("/");
      const poId = parts[3];
      const simPurchases = getStored("sim_purchases", mockPurchaseOrders);
      const pIdx = simPurchases.findIndex(po => po.id === poId);
      
      if (pIdx === -1) {
        return jsonResponse({ success: false, message: "Purchase order not found" }, 404);
      }

      const body = JSON.parse(options.body as string || "{}");
      const status = body.status;
      const userId = body.userId || activeUser.id;

      const oldPO = simPurchases[pIdx];
      oldPO.status = status;
      if (status === "Received") {
        oldPO.paymentStatus = "Paid";
        const simProducts = getStored("sim_products", mockProducts);
        const simMovements = getStored("sim_stock_movements", []);
        for (const item of oldPO.items) {
          const prodIdx = simProducts.findIndex(p => p.id === item.productId);
          if (prodIdx !== -1) {
            const prod = simProducts[prodIdx];
            prod.stock += item.quantity;
            prod.status = "In Stock";
            simProducts[prodIdx] = prod;

            simMovements.unshift({
              id: "SM" + String(simMovements.length + 1).padStart(3, "0"),
              productId: prod.id,
              productName: prod.name,
              type: "IN",
              quantity: item.quantity,
              sourceWarehouse: `Supplier Delivery (${oldPO.supplierName})`,
              destinationWarehouse: prod.warehouseLocation,
              userId,
              userName: activeUser.name,
              timestamp: new Date().toISOString(),
              reason: `Purchase Order ${oldPO.poNumber} Received`,
              batchNumber: "BATCH-" + Math.floor(100 + Math.random() * 900)
            });
          }
        }
        setStored("sim_products", simProducts);
        setStored("sim_stock_movements", simMovements);
      }
      
      simPurchases[pIdx] = oldPO;
      setStored("sim_purchases", simPurchases);

      // Audit
      const simAuditLogs = getStored("sim_audit_logs", mockAuditLogs);
      simAuditLogs.unshift({
        id: "AUD" + String(simAuditLogs.length + 1).padStart(3, "0"),
        userId,
        userName: activeUser.name,
        userRole: activeUser.role,
        action: "Receive Purchase Order",
        details: `Received Procurement Delivery PO ${oldPO.poNumber} and incremented stock levels`,
        ipAddress: "127.0.0.1",
        timestamp: new Date().toISOString()
      });
      setStored("sim_audit_logs", simAuditLogs);

      return jsonResponse({ success: true, order: oldPO });
    }

    // 7. Warehouse Transfers & Write-Downs
    if (pathname === "/api/inventory/transfer" && options.method === "POST") {
      const body = JSON.parse(options.body as string || "{}");
      const { productId, quantity, fromWarehouse, toWarehouse, userId } = body;
      const simProducts = getStored("sim_products", mockProducts);
      const prodIdx = simProducts.findIndex(p => p.id === productId);
      if (prodIdx !== -1) {
        const product = simProducts[prodIdx];
        product.warehouseLocation = toWarehouse;
        setStored("sim_products", simProducts);

        const simMovements = getStored("sim_stock_movements", []);
        simMovements.unshift({
          id: "SM" + String(simMovements.length + 1).padStart(3, "0"),
          productId: product.id,
          productName: product.name,
          type: "TRANSFER",
          quantity,
          sourceWarehouse: fromWarehouse,
          destinationWarehouse: toWarehouse,
          userId,
          userName: activeUser.name,
          timestamp: new Date().toISOString(),
          reason: `Internal stock transfer between warehouses`
        });
        setStored("sim_stock_movements", simMovements);
      }
      return jsonResponse({ success: true });
    }

    if (pathname === "/api/inventory/writedown" && options.method === "POST") {
      const body = JSON.parse(options.body as string || "{}");
      const { productId, quantity, reason, userId, warehouse } = body;
      const simProducts = getStored("sim_products", mockProducts);
      const prodIdx = simProducts.findIndex(p => p.id === productId);
      if (prodIdx !== -1) {
        const product = simProducts[prodIdx];
        product.stock = Math.max(0, product.stock - quantity);
        if (product.stock === 0) product.status = "Out of Stock";
        else if (product.stock <= product.minStock) product.status = "Low Stock";
        setStored("sim_products", simProducts);

        const simMovements = getStored("sim_stock_movements", []);
        simMovements.unshift({
          id: "SM" + String(simMovements.length + 1).padStart(3, "0"),
          productId: product.id,
          productName: product.name,
          type: "OUT",
          quantity,
          sourceWarehouse: warehouse,
          destinationWarehouse: "Write Off (Shrinkage)",
          userId,
          userName: activeUser.name,
          timestamp: new Date().toISOString(),
          reason: `Stock Write-Down: ${reason}`
        });
        setStored("sim_stock_movements", simMovements);
      }
      return jsonResponse({ success: true });
    }

    // 8. General Logging Feeds
    if (pathname === "/api/stock-movements" && options.method === "GET") {
      return jsonResponse(getStored("sim_stock_movements", []));
    }
    if (pathname === "/api/audit-logs" && options.method === "GET") {
      return jsonResponse(getStored("sim_audit_logs", mockAuditLogs));
    }

    // 9. Automations & Workflows
    if (pathname === "/api/workflows") {
      if (options.method === "POST") {
        const body = JSON.parse(options.body as string || "{}");
        const name = body.name || "Predictive Sweeper";
        const userId = body.userId || activeUser.id;

        const simProducts = getStored("sim_products", mockProducts);
        const lowStock = simProducts.filter(p => p.stock <= p.minStock);

        const logs = getStored("sim_workflow_logs", []);
        const logId = "WFL" + String(logs.length + 1).padStart(3, "0");

        const newLog = {
          id: logId,
          name,
          timestamp: new Date().toISOString(),
          status: "Completed",
          actionsExecuted: `Audited ${simProducts.length} items. Discovered ${lowStock.length} safety stock violations.`,
          resultSummary: lowStock.length > 0 
            ? `Replenishment recommendation alert triggered for items: ${lowStock.map(p => p.name).join(", ")}`
            : "All inventory levels are safe and optimized."
        };

        logs.unshift(newLog);
        setStored("sim_workflow_logs", logs);

        // Audit
        const simAuditLogs = getStored("sim_audit_logs", mockAuditLogs);
        simAuditLogs.unshift({
          id: "AUD" + String(simAuditLogs.length + 1).padStart(3, "0"),
          userId,
          userName: activeUser.name,
          userRole: activeUser.role,
          action: "Run Automation Workflow",
          details: `Executed ${name} trigger - successfully audited logistics warehouse database`,
          ipAddress: "127.0.0.1",
          timestamp: new Date().toISOString()
        });
        setStored("sim_audit_logs", simAuditLogs);

        return jsonResponse({ success: true, log: newLog });
      }
    }
    if (pathname === "/api/workflows/history" && options.method === "GET") {
      return jsonResponse(getStored("sim_workflow_logs", []));
    }

    // 10. Settings & Notifications
    if (pathname === "/api/notifications") {
      if (options.method === "GET") {
        return jsonResponse(getStored("sim_notifications", mockNotifications));
      }
    }
    if (pathname === "/api/notifications/read-all" && options.method === "POST") {
      const simNotifs = getStored("sim_notifications", mockNotifications);
      simNotifs.forEach(n => n.read = true);
      setStored("sim_notifications", simNotifs);
      return jsonResponse({ success: true });
    }
    if (pathname === "/api/settings" && options.method === "GET") {
      return jsonResponse(getStored("sim_settings", defaultSettings));
    }
    if (pathname === "/api/users" && options.method === "GET") {
      return jsonResponse(getStored("sim_users", mockUsers));
    }
    if (pathname === "/api/mysql-status" && options.method === "GET") {
      return jsonResponse({ connected: false, message: "MySQL offline (Static / Serverless mode)" });
    }

    // 11. Outbound SMTP Simulator
    if (pathname === "/api/emails/smtp" && options.method === "GET") {
      return jsonResponse({ recipient: "reeganrock81@gmail.com", connected: false });
    }
    if (pathname === "/api/emails/logs" && options.method === "GET") {
      return jsonResponse(getStored("sim_email_logs", []));
    }
    if (pathname === "/api/emails/test" && options.method === "POST") {
      const body = JSON.parse(options.body as string || "{}");
      const recipient = body.recipient || "reeganrock81@gmail.com";
      const subject = body.subject || "Security Alert - SMTP Gateway Test Run";
      const bodyText = body.body || "Dynamic security diagnostic validation email dispatched.";

      const simEmailLogs = getStored("sim_email_logs", []);
      const newEmailLog = {
        id: "EML" + String(simEmailLogs.length + 1).padStart(3, "0"),
        recipient,
        subject,
        body: bodyText,
        timestamp: new Date().toISOString(),
        status: "Delivered",
        logEntry: {
          id: "LGE" + String(simEmailLogs.length + 1).padStart(3, "0"),
          status: "Delivered",
          messageId: "<simulated-msg-id@inventoryai.com>"
        }
      };
      simEmailLogs.unshift(newEmailLog);
      setStored("sim_email_logs", simEmailLogs);

      return jsonResponse({ success: true, logEntry: newEmailLog });
    }

    // 12. Smart AI Forecaster & Copilot Mock
    if (pathname === "/api/ai/bi" && options.method === "GET") {
      return jsonResponse({
        analysis: `### 📈 Strategic Inventory & Procurement Advisory Report
*Prepared by InventoryAI Copilot Core Engine (Simulated Fallback Mode)*

#### **Executive Summary**
Analysis of Warehouse A and B indicates overall health is optimized, but **critical focus is required** on specific lines:

1. **Category Velocity Evaluation:**
   - **Enterprise Hardware** constitutes **64%** of our tied-up capital.
   - **Mobile Devices** are experiencing the highest current sales velocity with short days-to-depletion.

2. **Immediate Recommendations:**
   - **Restock Now**: iPhone 15 Pro is running close to safety limits.
   - **Overstock Warnings**: Peripherals and Desk supplies have slow turn rates.`
      });
    }

    if (pathname === "/api/ai/chat" && options.method === "POST") {
      const body = JSON.parse(options.body as string || "{}");
      const prompt = body.prompt || "";
      
      let answer = `Hello! I am your serverless ERP AI Assistant. How can I assist you with your procurement today?`;
      if (prompt.toLowerCase().includes("stock") || prompt.toLowerCase().includes("low")) {
        answer = `### ⚠️ Low Stock Audit Report
Our inventory database currently registers **2 critical violations**:
1. **iPhone 15 Pro Max** (Mobile Devices): 2 units left (Safety minimum is 5).
2. **Li-Ion Battery Cell** (Consumables): 2 units left (Safety minimum is 20).

*Action Plan:* I suggest initiating a Draft PO to Pacific Gadgets Ltd immediately.`;
      } else if (prompt.toLowerCase().includes("revenue") || prompt.toLowerCase().includes("sales")) {
        answer = `### 📊 Real-Time Sales & Revenue Report
The daily transaction billing registers **$4,520** across all channels.
- Total invoices settled: 4
- Customer acquisition points awarded: 170
- Top category driving sales: Enterprise Hardware.`;
      }

      return jsonResponse({ reply: answer });
    }

    if (pathname === "/api/ai/generate-email" && options.method === "POST") {
      const body = JSON.parse(options.body as string || "{}");
      const pName = body.productName || "Generic Alert";
      const qty = body.stock || "0";
      
      return jsonResponse({
        subject: `🚨 [CRITICAL ALERT] Stock Exhaustion Warning: ${pName}`,
        body: `<h3>InventoryAI Safety Stock Violation</h3><p>This automated message serves to alert you that <strong>${pName}</strong> has dropped below safety stocks (Current: ${qty}). Please initiate reordering immediately.</p>`
      });
    }

    if (pathname === "/api/ai/agentic-run" && options.method === "POST") {
      return jsonResponse({
        analysis: "Completed predictive evaluation successfully.",
        reasoningSteps: [
          "Scanning relational MySQL catalog and in-memory stock registries...",
          "Identifying that item 'iPhone 15 Pro Max' (Mobile Devices) is at 2 units, below the 5 safety threshold limit.",
          "Generating recommended replenishment procurement draft..."
        ],
        actionsPlanned: [
          { title: "Review Stock Levels", description: "Audit stock levels across both warehouses." },
          { title: "Generate PO Draft", description: "Recommend purchase of 18 units of iPhone 15 Pro from Pacific Gadgets Ltd." }
        ]
      });
    }
  }

  // Final fallback to raw fetch
  return fetch(url, { ...options, headers: mergedHeaders });
}
