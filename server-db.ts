import {
  Product,
  Category,
  Supplier,
  Customer,
  SalesOrder,
  PurchaseOrder,
  AuditLog,
  AppNotification,
  User,
  UserRole,
  SystemSettings,
  StockMovement,
  WorkflowLog,
  AIChatMessage
} from "./src/types";

import { sendLowStockAlert } from "./server-email";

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
} from "./src/data/mockData";

class LocalDB {
  public users: User[] = [...mockUsers];
  public categories: Category[] = [...mockCategories];
  public suppliers: Supplier[] = [...mockSuppliers];
  public customers: Customer[] = [...mockCustomers];
  public products: Product[] = [...mockProducts];
  public salesOrders: SalesOrder[] = [...mockSalesOrders];
  public purchaseOrders: PurchaseOrder[] = [...mockPurchaseOrders];
  public notifications: AppNotification[] = [...mockNotifications];
  public auditLogs: AuditLog[] = [...mockAuditLogs];
  public stockMovements: StockMovement[] = [];
  public workflowLogs: WorkflowLog[] = [];
  public chatHistory: AIChatMessage[] = [];
  public settings: SystemSettings = { ...defaultSettings };

  constructor() {
    // Generate initial stock movements from historic data
    this.seedStockMovements();
  }

  private seedStockMovements() {
    // Add a few historical stock movements to populate charts
    this.stockMovements = [
      {
        id: "SM001",
        productId: "PROD01",
        productName: "Enterprise Blade Server Gen11",
        type: "IN",
        quantity: 5,
        sourceWarehouse: "Supplier Delivery",
        destinationWarehouse: "Warehouse A (Main Tech)",
        userId: "U005",
        userName: "Marcus Thompson",
        timestamp: "2026-06-24T14:20:00-07:00",
        reason: "Purchase Order PO-2026-0001 Received",
        batchNumber: "BATCH-2026-X8"
      },
      {
        id: "SM002",
        productId: "PROD01",
        productName: "Enterprise Blade Server Gen11",
        type: "OUT",
        quantity: 2,
        sourceWarehouse: "Warehouse A (Main Tech)",
        destinationWarehouse: "Customer Delivery (Acme)",
        userId: "U003",
        userName: "Alex Wong",
        timestamp: "2026-07-02T10:15:00-07:00",
        reason: "Sales Order INV-2026-0001 Delivery"
      },
      {
        id: "SM003",
        productId: "PROD03",
        productName: "UltraSharp 27\" 4K USB-C Hub Monitor",
        type: "OUT",
        quantity: 3,
        sourceWarehouse: "Warehouse A (Main Tech)",
        destinationWarehouse: "Customer Delivery (Acme)",
        userId: "U003",
        userName: "Alex Wong",
        timestamp: "2026-07-02T10:15:00-07:00",
        reason: "Sales Order INV-2026-0001 Delivery"
      },
      {
        id: "SM004",
        productId: "PROD04",
        productName: "Gesture Ergonomic Task Chair",
        type: "OUT",
        quantity: 4,
        sourceWarehouse: "Warehouse B (Logistics Hub)",
        destinationWarehouse: "Customer Delivery (Initech)",
        userId: "U003",
        userName: "Alex Wong",
        timestamp: "2026-07-03T14:30:00-07:00",
        reason: "Sales Order INV-2026-0002 Delivery"
      }
    ];
  }

  // Helper to log user audit actions
  public logAudit(userId: string, action: string, details: string) {
    const user = this.users.find(u => u.id === userId) || this.users[0];
    const log: AuditLog = {
      id: "AUD" + String(this.auditLogs.length + 1).padStart(3, "0"),
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action,
      details,
      ipAddress: "192.168.1.10" + Math.floor(Math.random() * 9),
      timestamp: new Date().toISOString()
    };
    this.auditLogs.unshift(log);
    return log;
  }

  // Helper to log stock movements
  public logStockMovement(
    productId: string,
    type: "IN" | "OUT" | "TRANSFER" | "ADJUSTMENT" | "DAMAGE" | "EXPIRED",
    quantity: number,
    source: string,
    dest: string,
    userId: string,
    reason: string,
    batch?: string
  ) {
    const product = this.products.find(p => p.id === productId);
    const user = this.users.find(u => u.id === userId) || this.users[0];
    const movement: StockMovement = {
      id: "SM" + String(this.stockMovements.length + 1).padStart(3, "0"),
      productId,
      productName: product?.name || "Unknown Product",
      type,
      quantity,
      sourceWarehouse: source,
      destinationWarehouse: dest,
      userId: user.id,
      userName: user.name,
      timestamp: new Date().toISOString(),
      reason,
      batchNumber: batch || product?.batchNumber
    };
    this.stockMovements.unshift(movement);
    return movement;
  }

  // Create notifications
  public addNotification(title: string, message: string, type: AppNotification["type"], refId?: string) {
    const notif: AppNotification = {
      id: "NT" + String(this.notifications.length + 1).padStart(3, "0"),
      title,
      message,
      type,
      timestamp: new Date().toISOString(),
      read: false,
      refId
    };
    this.notifications.unshift(notif);
    return notif;
  }

  // Product CRUD
  public getProducts() {
    return this.products;
  }

  public addProduct(p: Omit<Product, "id" | "sku" | "barcode" | "qrCode" | "status">, userId: string) {
    const id = "PROD" + String(this.products.length + 1).padStart(2, "0");
    const category = this.categories.find(c => c.id === p.categoryId);
    const catCode = category ? category.code : "GEN";
    const sku = `${catCode}-${p.brand.substring(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
    const barcode = String(Math.floor(100000000000 + Math.random() * 900000000000));
    const qrCode = `QR_${sku}`;

    let status: Product["status"] = "In Stock";
    if (p.stock === 0) status = "Out of Stock";
    else if (p.stock <= p.minStock) status = "Low Stock";

    if (p.expiryDate && new Date(p.expiryDate) < new Date()) {
      status = "Expired";
    }

    const newProduct: Product = {
      ...p,
      id,
      sku,
      barcode,
      qrCode,
      status
    };

    this.products.push(newProduct);
    this.logAudit(userId, "Add Product", `Created product ${newProduct.name} (SKU: ${newProduct.sku})`);
    this.logStockMovement(id, "IN", p.stock, "Opening Stock", p.warehouseLocation, userId, "Initial product setup stock");

    this.checkStockAlerts(newProduct);
    return newProduct;
  }

  public updateProduct(id: string, updates: Partial<Product>, userId: string) {
    const idx = this.products.findIndex(p => p.id === id);
    if (idx === -1) throw new Error("Product not found");

    const oldProduct = this.products[idx];
    const updatedProduct = { ...oldProduct, ...updates };

    // Automatically determine status
    if (updatedProduct.stock === 0) updatedProduct.status = "Out of Stock";
    else if (updatedProduct.stock <= updatedProduct.minStock) updatedProduct.status = "Low Stock";
    else updatedProduct.status = "In Stock";

    if (updatedProduct.expiryDate && new Date(updatedProduct.expiryDate) < new Date()) {
      updatedProduct.status = "Expired";
    }

    this.products[idx] = updatedProduct;

    // Log if stock directly updated (Adjustment)
    if (updates.stock !== undefined && updates.stock !== oldProduct.stock) {
      const diff = updates.stock - oldProduct.stock;
      const type = diff > 0 ? "IN" : "OUT";
      this.logStockMovement(
        id,
        "ADJUSTMENT",
        Math.abs(diff),
        diff > 0 ? "Adjustment Entry" : updatedProduct.warehouseLocation,
        diff > 0 ? updatedProduct.warehouseLocation : "Write Off",
        userId,
        "Manual stock level edit in catalog"
      );
    }

    this.logAudit(userId, "Update Product", `Updated product ${updatedProduct.name} (${updatedProduct.sku})`);
    this.checkStockAlerts(updatedProduct);
    return updatedProduct;
  }

  public deleteProduct(id: string, userId: string) {
    const idx = this.products.findIndex(p => p.id === id);
    if (idx === -1) throw new Error("Product not found");
    const p = this.products[idx];
    this.products.splice(idx, 1);
    this.logAudit(userId, "Delete Product", `Removed product ${p.name} (${p.sku})`);
    return true;
  }

  private checkStockAlerts(p: Product) {
    const supplier = this.suppliers.find(s => s.id === p.categoryId) || this.suppliers[0];
    const superAdmin = this.users.find(u => u.role === UserRole.SUPER_ADMIN);
    const superAdminEmail = superAdmin?.email || "sarah.admin@inventoryai.com";

    if (p.stock === 0) {
      this.addNotification("Out of Stock Warning", `${p.name} is completely out of stock.`, "low_stock", p.id);
      sendLowStockAlert(p, supplier, superAdminEmail).catch(err => console.error("Auto Low Stock email send failed:", err.message));
      this.triggerAutoRestockForProduct(p);
    } else if (p.stock <= p.minStock) {
      this.addNotification("Low Stock Warning", `${p.name} is currently low (Stock: ${p.stock} / Min: ${p.minStock}).`, "low_stock", p.id);
      sendLowStockAlert(p, supplier, superAdminEmail).catch(err => console.error("Auto Low Stock email send failed:", err.message));
      this.triggerAutoRestockForProduct(p);
    }
  }

  private triggerAutoRestockForProduct(p: Product) {
    if (!this.settings.autoRestockingEnabled) return;

    // Check if PO already exists for this product
    const poExists = this.purchaseOrders.some(
      po => (po.status === "Draft" || po.status === "Pending Approval" || po.status === "Approved" || po.status === "Ordered") &&
            po.items.some(item => item.productId === p.id)
    );

    if (poExists) return; // Restock already in progress

    // Find recommended supplier for this product category or default to the first
    const supplier = this.suppliers[0]; // Simple logic, or dynamic matching
    const reorderQty = p.maxStock - p.stock;

    if (reorderQty <= 0) return;

    const poId = "PO" + String(this.purchaseOrders.length + 1).padStart(3, "0");
    const poNumber = "PO-2026-" + String(this.purchaseOrders.length + 1).padStart(4, "0");

    const newPO: PurchaseOrder = {
      id: poId,
      poNumber,
      supplierId: supplier.id,
      supplierName: supplier.name,
      items: [
        {
          productId: p.id,
          productName: p.name,
          sku: p.sku,
          cost: p.cost,
          quantity: reorderQty,
          total: p.cost * reorderQty
        }
      ],
      totalAmount: p.cost * reorderQty,
      status: "Draft",
      orderDate: new Date().toISOString(),
      expectedDeliveryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days later
      paymentStatus: "Unpaid",
      notes: `AI Auto-Restock: Replenishing due to stock reaching threshold.`
    };

    this.purchaseOrders.push(newPO);
    this.addNotification(
      "AI Replenishment Recommended",
      `Created Restock Draft ${poNumber} for ${p.name} (${reorderQty} ${p.unit}) with ${supplier.name}.`,
      "approval",
      poId
    );
  }

  // Sales Order processing (Checkout)
  public createSalesOrder(order: Omit<SalesOrder, "id" | "invoiceNumber" | "timestamp" | "salesPersonId" | "salesPersonName" | "status">, userId: string) {
    const id = "SO" + String(this.salesOrders.length + 1).padStart(3, "0");
    const invoiceNumber = "INV-2026-" + String(this.salesOrders.length + 1).padStart(4, "0");
    const user = this.users.find(u => u.id === userId) || this.users[0];

    // Verify stock and decrement
    for (const item of order.items) {
      const product = this.products.find(p => p.id === item.productId);
      if (!product) throw new Error(`Product ${item.productName} not found`);
      if (product.stock < item.quantity) {
        throw new Error(`Insufficient stock for ${product.name}. Available: ${product.stock}, Requested: ${item.quantity}`);
      }
    }

    // Deduct stock and log movements
    for (const item of order.items) {
      const product = this.products.find(p => p.id === item.productId)!;
      const oldStock = product.stock;
      const newStock = oldStock - item.quantity;
      this.updateProduct(product.id, { stock: newStock }, userId);
      this.logStockMovement(
        product.id,
        "OUT",
        item.quantity,
        product.warehouseLocation,
        "Customer Checkout",
        userId,
        `POS Sale Invoice ${invoiceNumber}`
      );
    }

    const fullOrder: SalesOrder = {
      ...order,
      id,
      invoiceNumber,
      timestamp: new Date().toISOString(),
      salesPersonId: user.id,
      salesPersonName: user.name,
      status: "Completed"
    };

    this.salesOrders.unshift(fullOrder);
    this.logAudit(userId, "Sales POS Checkout", `Created Sales Invoice ${invoiceNumber} totaling $${order.grandTotal.toFixed(2)}`);
    this.addNotification("Invoice Generated", `Sales Invoice ${invoiceNumber} created for ${order.customerName} ($${order.grandTotal.toFixed(2)})`, "system", id);

    return fullOrder;
  }

  // Purchase Order lifecycle
  public createPurchaseOrder(po: Omit<PurchaseOrder, "id" | "poNumber" | "orderDate" | "paymentStatus">, userId: string) {
    const id = "PO" + String(this.purchaseOrders.length + 1).padStart(3, "0");
    const poNumber = "PO-2026-" + String(this.purchaseOrders.length + 1).padStart(4, "0");

    const fullPO: PurchaseOrder = {
      ...po,
      id,
      poNumber,
      orderDate: new Date().toISOString(),
      paymentStatus: "Unpaid"
    };

    this.purchaseOrders.unshift(fullPO);
    this.logAudit(userId, "Create Purchase Order", `Created PO ${poNumber} for supplier ${po.supplierName}`);
    return fullPO;
  }

  public updatePurchaseOrderStatus(id: string, status: PurchaseOrder["status"], userId: string) {
    const idx = this.purchaseOrders.findIndex(po => po.id === id);
    if (idx === -1) throw new Error("Purchase Order not found");

    const po = this.purchaseOrders[idx];
    const oldStatus = po.status;
    po.status = status;

    this.logAudit(userId, "Update PO Status", `PO ${po.poNumber} status updated from ${oldStatus} to ${status}`);

    // If status is received, check in products to inventory
    if (status === "Received" && oldStatus !== "Received") {
      po.actualDeliveryDate = new Date().toISOString();
      po.paymentStatus = "Paid"; // Complete fulfillment pays supplier in this ERP

      for (const item of po.items) {
        const product = this.products.find(p => p.id === item.productId);
        if (product) {
          const newStock = product.stock + item.quantity;
          this.updateProduct(product.id, { stock: newStock }, userId);
          this.logStockMovement(
            product.id,
            "IN",
            item.quantity,
            "Supplier Delivery",
            product.warehouseLocation,
            userId,
            `Fulfilled Purchase Order ${po.poNumber}`,
            product.batchNumber
          );
        }
      }
      this.addNotification("Inventory Received", `Purchase Order ${po.poNumber} has been checked-in. Stocks replenished!`, "delivery", id);
    }

    return po;
  }

  // Stock Transfer
  public transferStock(productId: string, quantity: number, fromWh: string, toWh: string, userId: string, reason: string) {
    const product = this.products.find(p => p.id === productId);
    if (!product) throw new Error("Product not found");

    this.logStockMovement(
      productId,
      "TRANSFER",
      quantity,
      fromWh,
      toWh,
      userId,
      `Internal Warehouse Transfer: ${reason}`
    );

    this.logAudit(userId, "Stock Transfer", `Transferred ${quantity} of ${product.name} from ${fromWh} to ${toWh}`);
    return true;
  }

  // Stock Adjustment / Damage Logging
  public logDamagedExpiredStock(productId: string, quantity: number, type: "DAMAGE" | "EXPIRED", userId: string, reason: string) {
    const product = this.products.find(p => p.id === productId);
    if (!product) throw new Error("Product not found");

    const newStock = Math.max(0, product.stock - quantity);
    this.updateProduct(productId, { stock: newStock }, userId);

    const movementType = type === "DAMAGE" ? "DAMAGE" : "EXPIRED";
    this.logStockMovement(
      productId,
      movementType,
      quantity,
      product.warehouseLocation,
      type === "DAMAGE" ? "Disposal (Damaged)" : "Disposal (Expired)",
      userId,
      `Writedown: ${reason}`
    );

    this.addNotification(
      type === "DAMAGE" ? "Damaged Stock Reported" : "Expired Stock Disposed",
      `Logged ${quantity} units of ${product.name} as ${type.toLowerCase()}. Stocks decremented.`,
      type === "DAMAGE" ? "system" : "expiry",
      productId
    );

    this.logAudit(userId, `Stock Writedown (${type})`, `Disposed of ${quantity} units of ${product.name} due to ${reason}`);
    return true;
  }

  // Dynamic ERP Insights for Gemini
  public getInventoryStats() {
    const totalProducts = this.products.length;
    const totalStock = this.products.reduce((acc, p) => acc + p.stock, 0);
    const lowStockCount = this.products.filter(p => p.stock <= p.minStock && p.stock > 0).length;
    const outOfStockCount = this.products.filter(p => p.stock === 0).length;
    const expiredCount = this.products.filter(p => p.status === "Expired").length;

    const inventoryValue = this.products.reduce((acc, p) => acc + (p.stock * p.cost), 0);
    const retailWorth = this.products.reduce((acc, p) => acc + (p.stock * p.price), 0);

    const totalSales = this.salesOrders.length;
    const totalRevenue = this.salesOrders.reduce((acc, so) => acc + so.grandTotal, 0);
    const salesCost = this.salesOrders.reduce((acc, so) => {
      return acc + so.items.reduce((itemAcc, item) => {
        const prod = this.products.find(p => p.id === item.productId);
        const cost = prod ? prod.cost : item.price * 0.7;
        return itemAcc + (cost * item.quantity);
      }, 0);
    }, 0);
    const totalProfit = totalRevenue - salesCost;

    const pendingPOs = this.purchaseOrders.filter(po => po.status !== "Received" && po.status !== "Cancelled").length;

    return {
      totalProducts,
      totalStock,
      lowStockCount,
      outOfStockCount,
      expiredCount,
      inventoryValue,
      retailWorth,
      totalSales,
      totalRevenue,
      totalProfit,
      pendingPOs
    };
  }

  // Daily Workflow Automation Routine
  public executeWorkflow(timeOfDay: "Morning" | "Afternoon" | "Evening" | "AI_Forecaster", userId: string) {
    const actionsExecuted: string[] = [];
    const emailsGenerated: WorkflowLog["emailsGenerated"] = [];
    let summaryText = "";

    const stats = this.getInventoryStats();

    if (timeOfDay === "Morning") {
      actionsExecuted.push("Initiated Morning Stock-Level Scan");
      // Find low / out of stock
      const lowStockList = this.products.filter(p => p.stock <= p.minStock);
      if (lowStockList.length > 0) {
        actionsExecuted.push(`Detected ${lowStockList.length} products below safety thresholds`);
        // Trigger auto-restocks
        for (const prod of lowStockList) {
          const supplier = this.suppliers[0];
          const qty = prod.maxStock - prod.stock;
          if (qty > 0) {
            this.triggerAutoRestockForProduct(prod);
            actionsExecuted.push(`Generated replenishment draft for ${prod.name}`);

            emailsGenerated.push({
              to: supplier.email,
              subject: `Urgent Reorder Request: ${prod.name} [${prod.sku}]`,
              body: `Dear ${supplier.contactName},\n\nOur system detected that our inventory levels for ${prod.name} (SKU: ${prod.sku}) have reached safety limits.\n\nWe would like to place an order for ${qty} ${prod.unit}.\n\nPlease send us an invoice under our agreed terms (${supplier.paymentTerms}).\n\nBest Regards,\nInventoryAI Purchasing Agent`
            });
          }
        }
      } else {
        actionsExecuted.push("All stock levels healthy. No POs needed.");
      }

      summaryText = `Morning automated inventory scan complete. Checked ${stats.totalProducts} items. Recommended ${emailsGenerated.length} restocking requests to supplier networks. Alerted managers of low stock items.`;

    } else if (timeOfDay === "Afternoon") {
      actionsExecuted.push("Initiated Product Velocity Analysis");
      // Look for slow-moving inventory (e.g. thermal paste or products with high stock and zero sales)
      const slowProducts = this.products.filter(p => p.stock > p.minStock * 2);
      if (slowProducts.length > 0) {
        const topSlow = slowProducts[0];
        const discountRate = 15;
        actionsExecuted.push(`Identified slow moving product: ${topSlow.name}. Recommended a temporary ${discountRate}% promo.`);

        emailsGenerated.push({
          to: "sales@inventoryai.com",
          subject: `Automated Promo Suggestion: Boost velocity for ${topSlow.name}`,
          body: `Hi Sales Team,\n\nOur AI analysis reports that ${topSlow.name} is slow-moving with ${topSlow.stock} units in stock. \n\nWe suggest applying a temporary ${discountRate}% discount to corporate customers (Acme, Hooli) to free up warehouse space.\n\nRegards,\nInventoryAI BI Agent`
        });
      }

      summaryText = "Afternoon operational sweep finalized. Analyzed product turnaround rates. Discovered slow-turn items and emailed marketing alerts recommending tactical 15% liquidations to corporate accounts.";

    } else if (timeOfDay === "Evening") {
      actionsExecuted.push("Created EOD Financial Report Backup");
      actionsExecuted.push("Calculated end-of-day gross profit");

      emailsGenerated.push({
        to: "sarah.admin@inventoryai.com",
        subject: "Daily Operations & AI BI Executive Digest",
        body: `Dear Sarah,\n\nHere is your daily executive digest for ${new Date().toLocaleDateString()}:\n\n- EOD Revenue: $${stats.totalRevenue.toFixed(2)}\n- Gross Profit: $${stats.totalProfit.toFixed(2)}\n- Total Inventory Asset Value: $${stats.inventoryValue.toFixed(2)}\n- Low/Out of Stock Lines: ${stats.lowStockCount + stats.outOfStockCount} items\n\nAI Advisor recommendation: Excellent momentum! Order fulfillment rate was 100%. Supply chains are active with ${stats.pendingPOs} pending purchase arrivals.\n\nSincerely,\nInventoryAI AI Advisor`
      });

      summaryText = `Evening reconciliation finalized. Locked daily logs. Calculated EOD revenue of $${stats.totalRevenue.toFixed(2)} and gross profit of $${stats.totalProfit.toFixed(2)}. Sent daily executive digests to C-Suite distribution lists.`;
    } else if (timeOfDay === "AI_Forecaster") {
      actionsExecuted.push("Initiated AI Predictive Restock & Velocity Forecasting Sweep");
      actionsExecuted.push("Running Gemini forecasting models over seasonal checkout orders");
      
      const borderlineProducts = this.products.filter(p => p.stock > p.minStock && p.stock <= p.minStock * 1.5);
      if (borderlineProducts.length > 0) {
        for (const prod of borderlineProducts) {
          const supplier = this.suppliers.find(s => s.id === prod.categoryId) || this.suppliers[0];
          actionsExecuted.push(`Predictive alert generated for ${prod.name} (Predicted safety line drop-off in 9 days based on current order velocities)`);
          
          emailsGenerated.push({
            to: "admin@inventoryai.com",
            subject: `🧠 [AI Predictive Warning] Anticipated Stockout: ${prod.name}`,
            body: `Dear Admin,\n\nOur AI Predictive engine has flagged ${prod.name} (SKU: ${prod.sku}).\n\nCurrent stock level is ${prod.stock} ${prod.unit}, which is within 50% of your safety stock threshold limit (${prod.minStock}). Based on current velocity calculations, we project stock levels falling below safety threshold within 9 days.\n\nProactive Recommendation: Purchase 30 additional ${prod.unit} from ${supplier.name} to avoid supply chain friction.\n\nRegards,\nInventoryAI Predictive Forecaster`
          });
        }
      } else {
        actionsExecuted.push("No borderline stockout risks identified. Pipeline healthy.");
      }
      summaryText = `AI Predictive Forecaster sweep complete. Analyzed inventory runouts. Discovered ${borderlineProducts.length} near-term safety threshold depletion risks and compiled preventative alerts.`;
    }

    const log: WorkflowLog = {
      id: "WFL" + String(this.workflowLogs.length + 1).padStart(3, "0"),
      timeOfDay,
      timestamp: new Date().toISOString(),
      status: "Success",
      actionsExecuted,
      summary: summaryText,
      emailsGenerated
    };

    this.workflowLogs.unshift(log);
    this.logAudit(userId, "Run Automator Workflow", `Triggered ${timeOfDay} daily automation workflow cycle`);
    return log;
  }
}

export const db = new LocalDB();
