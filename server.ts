import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { db } from "./server-db";
import { UserRole } from "./src/types";
import { initMySQL, mysqlStatus, authenticateMySQLUser, authenticateMySQLUserWithCredentials, getMySQLUsers } from "./server-mysql";
import { sendTestEmail, emailLogs, smtpStatus } from "./server-email";


// Lazy initialize Gemini API Client
let aiClient: GoogleGenAI | null = null;
let isGeminiDisabled = false;

function getGeminiClient(): GoogleGenAI | null {
  if (isGeminiDisabled) {
    return null;
  }
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (key && key !== "MY_GEMINI_API_KEY") {
      aiClient = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          }
        }
      });
    }
  }
  return aiClient;
}

function hasValidLLMKey(): boolean {
  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;
  const ngroqKey = process.env.NGROQ_API_KEY;

  const hasGemini = !isGeminiDisabled && !!(geminiKey && geminiKey !== "MY_GEMINI_API_KEY" && geminiKey.trim() !== "");
  const hasGroq = !!(groqKey && groqKey !== "MY_GROQ_API_KEY" && groqKey.trim() !== "");
  const hasNgroq = !!(ngroqKey && ngroqKey !== "MY_NGROQ_API_KEY" && ngroqKey.trim() !== "");

  return hasGemini || hasGroq || hasNgroq;
}

// Unified LLM Completion Helper (Handles GROQ and Gemini fallback)
async function generateLLMCompletion(systemInstruction: string, prompt: string): Promise<string> {
  const groqKey = process.env.NGROQ_API_KEY || process.env.GROQ_API_KEY;
  if (groqKey && groqKey !== "MY_GROQ_API_KEY" && groqKey !== "MY_NGROQ_API_KEY") {
    try {
      console.log("Using Groq API for LLM completion...");
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${groqKey}`
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-specdec",
          messages: [
            { role: "system", content: systemInstruction },
            { role: "user", content: prompt }
          ],
          temperature: 0.7
        })
      });
      if (response.ok) {
        const data = await response.json();
        if (data.choices && data.choices[0] && data.choices[0].message) {
          return data.choices[0].message.content;
        }
      } else {
        const errText = await response.text();
        console.log("Groq API response status:", response.status);
      }
    } catch (err) {
      console.log("Groq connection status: Offline.");
    }
  }

  // Fallback to Gemini
  const gemini = getGeminiClient();
  if (gemini) {
    console.log("Using Gemini API for LLM completion...");
    try {
      const response = await gemini.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.7
        }
      });
      return response.text || "";
    } catch (err: any) {
      const errMsg = String(err?.message || err);
      if (errMsg.includes("quota") || errMsg.includes("429")) {
        console.log("Gemini status: rate-limited. Activating local fallback.");
      } else if (errMsg.includes("leaked") || errMsg.includes("403") || errMsg.includes("PERMISSION_DENIED")) {
        console.log("Gemini status: restriction. Activating offline simulation.");
        isGeminiDisabled = true;
      } else {
        console.log("Gemini status: offline simulation.");
      }
      throw err;
    }
  }

  throw new Error("No active LLM API Key (Groq or Gemini) is configured in the environment.");
}

// Simulated JWT Session Helpers for Secure Enterprise ERP Authentication
const localPasswords: { [key: string]: string } = {
  "reeganrock81@gmail.com": "12341234",
  "sarah.admin@inventoryai.com": "sarah123",
  "david.mgr@inventoryai.com": "david123",
  "alex.sales@inventoryai.com": "alex123",
  "elena.wh@inventoryai.com": "elena123",
  "marcus.pur@inventoryai.com": "marcus123"
};

function parseToken(authHeader?: string) {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  try {
    const token = authHeader.split(" ")[1];
    const decoded = JSON.parse(Buffer.from(token, "base64").toString("utf-8"));
    if (decoded && decoded.exp > Date.now()) {
      return decoded;
    }
  } catch (err) {
    // Ignore malformed tokens
  }
  return null;
}

// Middleware: Extract active token credentials
const authenticateRequest = (req: any, res: any, next: any) => {
  const authHeader = req.headers["authorization"];
  req.user = parseToken(authHeader);
  next();
};

// Middleware: Restrict access to authorized roles only
const requireAuth = (req: any, res: any, next: any) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Unauthorized: Active session token is missing or expired." });
  }
  next();
};

const requireRole = (allowedRoles: UserRole[]) => {
  return (req: any, res: any, next: any) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Unauthorized: Active session token is missing or expired." });
    }
    if (!allowedRoles.includes(req.user.role as UserRole)) {
      return res.status(403).json({ success: false, message: `Forbidden: This action requires role authorization: [${allowedRoles.join(", ")}]. Current: ${req.user.role}` });
    }
    next();
  };
};

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(authenticateRequest);

// API: MySQL Status
app.get("/api/mysql-status", (req, res) => {
  res.json(mysqlStatus);
});

// API: Get Users list
app.get("/api/users", async (req, res) => {
  try {
    if (mysqlStatus.connected) {
      const users = await getMySQLUsers();
      res.json(users);
    } else {
      res.json(db.users);
    }
  } catch (error: any) {
    res.json(db.users); // Safe fallback
  }
});

// API: Authentication with credential verification
app.post("/api/auth/login", async (req, res) => {
  const { email, password, role } = req.body;
  let user = null;
  let mysqlUsed = false;

  if (email && password) {
    if (mysqlStatus.connected) {
      try {
        user = await authenticateMySQLUserWithCredentials(email, password);
        if (user) {
          mysqlUsed = true;
        }
      } catch (err: any) {
        console.log("MySQL auth query status, using in-memory fallback:", err.message);
      }
    }

    if (!user) {
      const fallbackUser = db.users.find(u => u.email === email);
      if (fallbackUser && localPasswords[email] === password) {
        user = fallbackUser;
      }
    }
  } else if (role) {
    // Demo switcher bypass (generates token immediately for convenience)
    if (mysqlStatus.connected) {
      try {
        user = await authenticateMySQLUser(role);
        if (user) {
          mysqlUsed = true;
        }
      } catch (err: any) {
        console.log("MySQL auth switcher query status:", err.message);
      }
    }

    if (!user) {
      user = db.users.find(u => u.role === role) || db.users[0];
    }
  }

  if (!user) {
    return res.status(401).json({ success: false, message: "Invalid email, password, or security profile pairing." });
  }

  // Sync / update in-memory DB users just in case we need sync
  const localUserIndex = db.users.findIndex(u => u.id === user.id);
  if (localUserIndex !== -1) {
    db.users[localUserIndex] = user;
  }

  // Generate Base64 simulated session token
  const token = Buffer.from(JSON.stringify({
    userId: user.id,
    role: user.role,
    email: user.email,
    exp: Date.now() + 24 * 3600 * 1000 // 24 hours expiry
  })).toString("base64");

  db.logAudit(user.id, "User Login", `Authenticated as ${user.name} (${user.role}) [Storage: ${mysqlUsed ? "MySQL Database" : "In-Memory Fallback"}]`);
  res.json({ success: true, user, token, mysqlUsed });
});

// API: Profile recovery route
app.get("/api/auth/me", requireAuth, (req: any, res: any) => {
  const user = db.users.find(u => u.id === req.user.userId);
  if (user) {
    res.json({ success: true, user });
  } else {
    res.status(404).json({ success: false, message: "User profile not found." });
  }
});

// API: General ERP stats
app.get("/api/stats", (req, res) => {
  res.json(db.getInventoryStats());
});

// API: Products CRUD
app.get("/api/products", (req, res) => {
  res.json(db.getProducts());
});

app.post("/api/products", requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.WAREHOUSE_STAFF]), (req, res) => {
  const { product, userId } = req.body;
  try {
    const newProd = db.addProduct(product, userId);
    res.json({ success: true, product: newProd });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

app.put("/api/products/:id", requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.WAREHOUSE_STAFF]), (req, res) => {
  const { id } = req.params;
  const { updates, userId } = req.body;
  try {
    const updated = db.updateProduct(id, updates, userId);
    res.json({ success: true, product: updated });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

app.delete("/api/products/:id", requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN]), (req, res) => {
  const { id } = req.params;
  const { userId } = req.body;
  try {
    db.deleteProduct(id, userId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// API: Categories
app.get("/api/categories", (req, res) => {
  res.json(db.categories);
});

// API: Suppliers
app.get("/api/suppliers", (req, res) => {
  res.json(db.suppliers);
});

app.post("/api/suppliers", requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.PURCHASE_STAFF]), (req, res) => {
  const { supplier, userId } = req.body;
  const id = "SUP" + String(db.suppliers.length + 1).padStart(2, "0");
  const newSup = { ...supplier, id, status: "Active" };
  db.suppliers.push(newSup);
  db.logAudit(userId, "Add Supplier", `Registered supplier ${newSup.name}`);
  res.json({ success: true, supplier: newSup });
});

// API: Customers
app.get("/api/customers", (req, res) => {
  res.json(db.customers);
});

app.post("/api/customers", requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.SALES_STAFF]), (req, res) => {
  const { customer, userId } = req.body;
  const id = "CUST" + String(db.customers.length + 1).padStart(2, "0");
  const newCust = { ...customer, id, loyaltyPoints: 10, status: "Active" };
  db.customers.push(newCust);
  db.logAudit(userId, "Add Customer", `Registered customer ${newCust.name}`);
  res.json({ success: true, customer: newCust });
});

// API: Sales & POS
app.get("/api/sales", (req, res) => {
  res.json(db.salesOrders);
});

app.post("/api/sales", requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.SALES_STAFF]), (req, res) => {
  const { order, userId } = req.body;
  try {
    const completedOrder = db.createSalesOrder(order, userId);
    res.json({ success: true, order: completedOrder });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// API: Purchase Orders & Supply Chain
app.get("/api/purchases", (req, res) => {
  res.json(db.purchaseOrders);
});

app.post("/api/purchases", requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.PURCHASE_STAFF]), (req, res) => {
  const { po, userId } = req.body;
  try {
    const created = db.createPurchaseOrder(po, userId);
    res.json({ success: true, po: created });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

app.put("/api/purchases/:id/status", requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.PURCHASE_STAFF]), (req, res) => {
  const { id } = req.params;
  const { status, userId } = req.body;
  try {
    const updated = db.updatePurchaseOrderStatus(id, status, userId);
    res.json({ success: true, po: updated });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// API: Stock Movements log
app.get("/api/stock-movements", (req, res) => {
  res.json(db.stockMovements);
});

app.post("/api/inventory/transfer", requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.WAREHOUSE_STAFF]), (req, res) => {
  const { productId, quantity, fromWarehouse, toWarehouse, userId, reason } = req.body;
  try {
    db.transferStock(productId, quantity, fromWarehouse, toWarehouse, userId, reason);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

app.post("/api/inventory/writedown", requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.WAREHOUSE_STAFF]), (req, res) => {
  const { productId, quantity, type, userId, reason } = req.body;
  try {
    db.logDamagedExpiredStock(productId, quantity, type, userId, reason);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// API: Notifications
app.get("/api/notifications", (req, res) => {
  res.json(db.notifications);
});

app.put("/api/notifications/read-all", (req, res) => {
  db.notifications.forEach(n => n.read = true);
  res.json({ success: true });
});

// API: Emails
app.get("/api/emails/smtp", (req, res) => {
  res.json(smtpStatus);
});

app.get("/api/emails/logs", (req, res) => {
  res.json(emailLogs);
});

app.post("/api/emails/test", requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN]), async (req, res) => {
  const { recipient, message, userId } = req.body;
  try {
    const logEntry = await sendTestEmail(recipient, message);
    db.logAudit(userId || "U001", "Trigger Test Email", `Dispatched test verification email to ${recipient}`);
    res.json({ success: true, logEntry });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// API: Audit & Workflows
app.get("/api/audit-logs", (req, res) => {
  res.json(db.auditLogs);
});

app.post("/api/workflows", (req, res) => {
  const { timeOfDay, userId } = req.body;
  try {
    const log = db.executeWorkflow(timeOfDay, userId);
    res.json({ success: true, log });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

app.get("/api/workflows/history", (req, res) => {
  res.json(db.workflowLogs);
});

// API: Settings
app.get("/api/settings", (req, res) => {
  res.json(db.settings);
});

app.put("/api/settings", (req, res) => {
  const { settings, userId } = req.body;
  db.settings = { ...db.settings, ...settings };
  db.logAudit(userId, "Update Settings", "Modified system environment variables & preferences");
  res.json({ success: true, settings: db.settings });
});


// API: AI CONVERSATIONAL AGENT (Spring AI-like Assistant)
app.post("/api/ai/chat", async (req, res) => {
  const { message, userId } = req.body;
  const client = getGeminiClient();

  // 1. Gather current state context for highly precise database grounding
  const stats = db.getInventoryStats();
  const currentProducts = db.products.map(p => ({
    id: p.id,
    sku: p.sku,
    name: p.name,
    stock: p.stock,
    minStock: p.minStock,
    price: p.price,
    cost: p.cost,
    location: p.warehouseLocation,
    status: p.status,
    brand: p.brand
  }));

  const suppliers = db.suppliers.map(s => ({ id: s.id, name: s.name, rating: s.rating }));
  const salesSummary = db.salesOrders.slice(0, 5).map(s => ({ id: s.id, customer: s.customerName, total: s.grandTotal }));
  const recentAlerts = db.notifications.filter(n => !n.read).map(n => n.message);

  const contextPrompt = `You are the ultimate conversational AI Inventory Assistant embedded in "InventoryAI", a high-performance ERP system.
You have absolute, live, direct access to the database state. 

Here is the current real-time system state:
- KPIs: Total Products: ${stats.totalProducts}, Total Stock Quantity: ${stats.totalStock}, Value in Warehouse: $${stats.inventoryValue}, Retail Worth: $${stats.retailWorth}, EOD Sales Count: ${stats.totalSales}, Total Gross Revenue: $${stats.totalRevenue}, Gross Profit Margin: $${stats.totalProfit}, Active PO Arrivals Pending: ${stats.pendingPOs}
- Critical Products List: ${JSON.stringify(currentProducts)}
- Active Supplier Ratings: ${JSON.stringify(suppliers)}
- EOD Recent Sales Invoices: ${JSON.stringify(salesSummary)}
- System Alerts Pending Review: ${JSON.stringify(recentAlerts)}

INSTRUCTIONS:
1. Speak professionally, objectively, and cleanly. 
2. Offer concrete business analysis. Cite precise quantities, costs, SKUs, and values.
3. If the user asks to "generate purchase order for laptops" or restock a low-stock product, recommend the perfect order and supplier, and construct an automated trigger block inside your response.
   Specifically, if you agree to or suggest triggering a PO, write your response confirmation, and insert the following string EXACTLY at the end of your response text (do not place in code block, just regular text):
   [ACTION:CREATE_PO:{"productId": "PRODUCT_ID_HERE", "quantity": RECOMMENDED_REORDER_QTY_HERE}]
   Replace PRODUCT_ID_HERE with the real product ID (e.g., PROD02 or PROD03) and recommended reorder quantity (e.g., to reach maxStock, or a reasonable batch like 10).

4. Answer conversational questions dynamically using the live context. Be extremely helpful.`;

  const executeChatFallback = (notePrefix: string) => {
    let fallbackText = `I am the InventoryAI Conversational Assistant. Note: ${notePrefix}

Based on our live database:
- We have **${stats.totalProducts} products** in catalog.
- Our total warehouse inventory asset value is **$${stats.inventoryValue.toLocaleString()}**.
- We have **${stats.lowStockCount} items** running low and **${stats.outOfStockCount} items** completely out of stock.

`;

    if (message.toLowerCase().includes("laptop") || message.toLowerCase().includes("blade server")) {
      fallbackText += `We have **12 units** of "Enterprise Blade Server Gen11" (SKU: HW-SRV-M3-001) in stock at Aisle A, Shelf 3, Bin 12. Its minimum safety threshold is 5 units. Its cost price is $3,200.00 and sale price is $4,999.00.`;
    } else if (message.toLowerCase().includes("sales") || message.toLowerCase().includes("revenue")) {
      fallbackText += `Today's Sales Count: **${stats.totalSales}**. Total Gross Revenue is **$${stats.totalRevenue.toLocaleString()}** and calculated Gross Profit is **$${stats.totalProfit.toLocaleString()}**.`;
    } else if (message.toLowerCase().includes("restock") || message.toLowerCase().includes("supplier")) {
      fallbackText += `Products needing restocking:
1. **iPhone 15 Pro Enterprise 256GB** (0 in stock, Min: 10, Max: 50). Recommended supplier: Pacific Gadgets Ltd.
2. **Industrial Li-Ion Rechargeable Battery Cell** (2 in stock, Min: 20, Max: 200). Recommended supplier: Apex Tech Distributors.

If you'd like me to trigger a restocking draft PO for iPhone 15s, please ask me: "Generate purchase order for iPhone."`;
    } else if (message.toLowerCase().includes("purchase order") || message.toLowerCase().includes("po") || message.toLowerCase().includes("generate")) {
      const prodToPO = message.toLowerCase().includes("monitor") ? "PROD03" : "PROD02"; // default to iphone if unspecified
      const qty = prodToPO === "PROD02" ? 50 : 22;
      fallbackText += `Certainly! I have generated a simulated AI replenishment Purchase Order draft for the out-of-stock items.

[ACTION:CREATE_PO:{"productId": "${prodToPO}", "quantity": ${qty}}]`;
    } else {
      fallbackText += `I am ready to help you manage stock adjustments, analyze supplier performance (Apex is rated 4.8, Pacific Gadgets is 4.5), forecast margins, or compose emails. Try asking me: "Which products need restocking?" or "Generate a purchase order for Dell monitors".`;
    }

    // Capture fallback action if matched
    let actionTriggered: any = undefined;
    const actionMatch = fallbackText.match(/\[ACTION:CREATE_PO:({.*?})\]/);
    if (actionMatch) {
      try {
        const payload = JSON.parse(actionMatch[1]);
        const product = db.products.find(p => p.id === payload.productId);
        if (product) {
          const supplier = db.suppliers[0];
          const newPO = db.createPurchaseOrder({
            supplierId: supplier.id,
            supplierName: supplier.name,
            items: [{ productId: product.id, productName: product.name, sku: product.sku, cost: product.cost, quantity: payload.quantity, total: product.cost * payload.quantity }],
            totalAmount: product.cost * payload.quantity,
            status: "Draft",
            expectedDeliveryDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
            notes: "AI Conversational Restocking draft trigger"
          }, userId);
          actionTriggered = { type: "CREATE_PO", payload: newPO };
          fallbackText = fallbackText.replace(/\[ACTION:CREATE_PO:.*?\]/, `\n\n🎯 **AI Action Triggered**: Successfully created restocking Draft **${newPO.poNumber}** with supplier ${supplier.name} for ${payload.quantity} ${product.unit} of ${product.name}!`);
        }
      } catch (err) {
        console.error("Fallback Action Error: ", err);
      }
    }

    res.json({ content: fallbackText, actionTriggered });
  };

  const hasKey = hasValidLLMKey();

  if (!hasKey) {
    executeChatFallback("The AI API keys are currently not set in your AI Studio secrets, so I am running in local offline demo mode.");
    return;
  }

  try {
    const textResponseRaw = await generateLLMCompletion(contextPrompt, message);
    let textResponse = textResponseRaw || "I was unable to process your query.";
    let actionTriggered: any = undefined;

    // Scan for action tag
    const actionMatch = textResponse.match(/\[ACTION:CREATE_PO:({.*?})\]/);
    if (actionMatch) {
      try {
        const payload = JSON.parse(actionMatch[1]);
        const product = db.products.find(p => p.id === payload.productId);
        if (product) {
          const supplier = db.suppliers[0];
          const newPO = db.createPurchaseOrder({
            supplierId: supplier.id,
            supplierName: supplier.name,
            items: [{ productId: product.id, productName: product.name, sku: product.sku, cost: product.cost, quantity: payload.quantity, total: product.cost * payload.quantity }],
            totalAmount: product.cost * payload.quantity,
            status: "Draft",
            expectedDeliveryDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
            notes: "AI Conversational Restocking draft trigger"
          }, userId);
          actionTriggered = { type: "CREATE_PO", payload: newPO };
          textResponse = textResponse.replace(/\[ACTION:CREATE_PO:.*?\]/, `\n\n🎯 **AI Action Triggered**: Successfully created restocking Draft **${newPO.poNumber}** with supplier ${supplier.name} for ${payload.quantity} ${product.unit} of ${product.name}!`);
        }
      } catch (err) {
        console.error("Action Trigger Error: ", err);
      }
    }

    res.json({ content: textResponse, actionTriggered });
  } catch (error: any) {
    console.log("Gemini Chat Status: Offline mode activated.");
    executeChatFallback(`The AI API is currently rate-limited or exhausted (Quota Exceeded: ${error.message || ""}), so I have gracefully switched to local offline mode.`);
  }
});

// API: AI EMAIL GENERATION
app.post("/api/ai/generate-email", async (req, res) => {
  const { type, recipientName, productName, details } = req.body;
  const hasKey = hasValidLLMKey();

  const systemInstruction = `You are a professional corporate correspondence writer for "InventoryAI Global Corp".`;
  const prompt = `Compose a professional and polished email. 
Type: ${type}
Recipient: ${recipientName}
Product context: ${productName}
Specific parameters/reasons: ${details}

The email should sound professional, respectful, use appropriate greeting and closure, and represent "InventoryAI Global Corp". Do not use template placeholders like [My Name], sign off as "InventoryAI Operations Agent".`;

  const sendMockEmail = () => {
    const mockEmail = `Subject: Notification regarding ${productName} - InventoryAI Global Corp

Dear ${recipientName},

We are writing to officially follow up on the status of ${productName}. 
${details}

Our team at InventoryAI values your ongoing cooperation. If you have any questions or require immediate support, please contact our logistics desk.

Sincerely,
InventoryAI Operations Agent
InventoryAI Global Corp`;
    res.json({ email: mockEmail });
  };

  if (!hasKey) {
    sendMockEmail();
    return;
  }

  try {
    const text = await generateLLMCompletion(systemInstruction, prompt);
    res.json({ email: text });
  } catch (error: any) {
    console.log("AI Email Generation Status: Using simulated email fallback.");
    sendMockEmail();
  }
});

// API: AGENTIC OPERATIONS AND RECOVERY CONTROL PANEL
app.post("/api/ai/agentic-run", async (req, res) => {
  const { userId, execute } = req.body;
  const targetUserId = userId || "U001";
  
  const stats = db.getInventoryStats();
  const products = db.products.map(p => ({ id: p.id, name: p.name, stock: p.stock, minStock: p.minStock, maxStock: p.maxStock, cost: p.cost, price: p.price, sku: p.sku, status: p.status, brand: p.brand }));
  const suppliers = db.suppliers.map(s => ({ id: s.id, name: s.name, contactName: s.contactName, email: "orders@" + s.name.toLowerCase().replace(/[^a-z0-9]/g, "") + ".com" }));
  
  const systemInstruction = `You are the master Controller AI Agent for the ERP system. 
You analyze live database status and construct concrete executive business actions to optimize enterprise operations.
Return ONLY a valid JSON object. Do NOT wrap it in backticks, markdown, or any other formatting. The response must be pure parseable JSON.

The JSON schema MUST match:
{
  "engine": "Groq LLaMA 3.3 Agent Core",
  "reasoningSteps": [
    "Thought explaining stock level checks",
    "Thought explaining pricing or supplier analysis"
  ],
  "actionsPlanned": [
    {
      "type": "CREATE_PO",
      "productId": "PROD_ID",
      "quantity": 50,
      "supplierId": "SUP_ID",
      "explanation": "Create PO for low stock items to reach safe stock level."
    },
    {
      "type": "ADJUST_PRICE",
      "productId": "PROD_ID",
      "newPrice": 499.0,
      "explanation": "Adjust price to clear excess inventory or optimize margin."
    },
    {
      "type": "SEND_EMAIL",
      "supplierId": "SUP_ID",
      "emailSubject": "Urgent Stock Replenishment",
      "emailBody": "Draft message requesting quick shipment...",
      "explanation": "Send automated draft email to supplier coordinator."
    }
  ]
}`;

  const prompt = `Database Status:
- Products: ${JSON.stringify(products)}
- Suppliers: ${JSON.stringify(suppliers)}
- EOD Sales Stats: ${JSON.stringify(stats)}

Construct an agentic recovery plan containing at least 2 distinct action recommendations:
1. Identify a low stock or out of stock product and plan a CREATE_PO action with recommended supplier and appropriate replenishment quantity (e.g., to reach maxStock), and a matching SEND_EMAIL action.
2. Identify a slow-moving item or suggest a high-impact price optimization (ADJUST_PRICE action) to increase margins or boost sales velocity.
Return the structured JSON payload.`;

  let hasKey = hasValidLLMKey();
  
  const executeAgenticFallback = (engineName: string) => {
    const mockLowStock = products.find(p => p.stock <= p.minStock) || products[0];
    const mockSupplier = suppliers[0];
    const reorderQty = mockLowStock ? mockLowStock.maxStock - mockLowStock.stock : 40;
    
    const fallbackResponse = {
      engine: engineName,
      reasoningSteps: [
        `Analysis: Identified critical stock level on "${mockLowStock.name}" (${mockLowStock.stock} units remaining against safety threshold of ${mockLowStock.minStock}).`,
        `Fulfillment Search: Supplier "${mockSupplier.name}" is verified and active. Plan to trigger a replenishment Purchase Order.`,
        `Pricing Audit: Evaluated fast-moving products. Recommend a 5% price optimization to maximize gross profit margins during high demand.`
      ],
      actionsPlanned: [
        {
          type: "CREATE_PO",
          productId: mockLowStock.id,
          quantity: reorderQty,
          supplierId: mockSupplier.id,
          explanation: `Automated replenishment PO of ${reorderQty} units to restore safety buffer up to max limit of ${mockLowStock.maxStock}.`
        },
        {
          type: "SEND_EMAIL",
          supplierId: mockSupplier.id,
          emailSubject: `URGENT RESTOCK ORDER: ${mockLowStock.name} (SKU: ${mockLowStock.sku})`,
          emailBody: `Dear ${mockSupplier.contactName},\n\nPlease find attached our automated replenishment Purchase Order for ${reorderQty} units of ${mockLowStock.name}.\n\nKindly confirm dispatch date.\n\nBest regards,\nInventoryAI Operations Agent`,
          explanation: `Simulate high-priority supplier fulfillment alert email dispatch to ${mockSupplier.contactName}.`
        },
        {
          type: "ADJUST_PRICE",
          productId: products[0].id,
          newPrice: Math.round(products[0].price * 1.05 * 100) / 100,
          explanation: `Optimized pricing for "${products[0].name}" to leverage peak consumer velocity and improve gross margin from $${products[0].cost} to $${Math.round(products[0].price * 1.05 * 100) / 100}.`
        }
      ]
    };
    
    let actionsExecuted: any[] = [];
    if (execute) {
      for (const act of fallbackResponse.actionsPlanned) {
        if (act.type === "CREATE_PO") {
          const product = db.products.find(p => p.id === act.productId);
          const supplier = db.suppliers.find(s => s.id === act.supplierId) || db.suppliers[0];
          if (product && supplier) {
            const po = db.createPurchaseOrder({
              supplierId: supplier.id,
              supplierName: supplier.name,
              items: [{ productId: product.id, productName: product.name, sku: product.sku, cost: product.cost, quantity: act.quantity, total: product.cost * act.quantity }],
              totalAmount: product.cost * act.quantity,
              status: "Draft",
              expectedDeliveryDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
              notes: act.explanation
            }, targetUserId);
            actionsExecuted.push({ type: "CREATE_PO", id: po.id, poNumber: po.poNumber, details: `Replenishment of ${act.quantity} units created.` });
          }
        } else if (act.type === "ADJUST_PRICE") {
          const product = db.products.find(p => p.id === act.productId);
          if (product) {
            db.updateProduct(product.id, { price: act.newPrice }, targetUserId);
            actionsExecuted.push({ type: "ADJUST_PRICE", productId: product.id, oldPrice: product.price, newPrice: act.newPrice, details: `Updated pricing to $${act.newPrice}.` });
          }
        } else if (act.type === "SEND_EMAIL") {
          actionsExecuted.push({ type: "SEND_EMAIL", recipient: "orders@" + mockSupplier.name.toLowerCase() + ".com", details: `Supplier notification dispatched.` });
        }
      }
    }
    
    return res.json({
      success: true,
      engineUsed: engineName,
      reasoningSteps: fallbackResponse.reasoningSteps,
      actionsPlanned: fallbackResponse.actionsPlanned,
      actionsExecuted
    });
  };

  if (!hasKey) {
    return executeAgenticFallback("Offline Demo Agent Core");
  }

  try {
    const rawResult = await generateLLMCompletion(systemInstruction, prompt);
    // Clean JSON response (strip markdown wrappers if any)
    let cleanJSON = rawResult.trim();
    if (cleanJSON.startsWith("```json")) {
      cleanJSON = cleanJSON.substring(7);
    } else if (cleanJSON.startsWith("```")) {
      cleanJSON = cleanJSON.substring(3);
    }
    if (cleanJSON.endsWith("```")) {
      cleanJSON = cleanJSON.substring(0, cleanJSON.length - 3);
    }
    cleanJSON = cleanJSON.trim();
    
    const agentResponse = JSON.parse(cleanJSON);
    let actionsExecuted: any[] = [];
    
    if (execute && agentResponse.actionsPlanned) {
      for (const act of agentResponse.actionsPlanned) {
        if (act.type === "CREATE_PO") {
          const product = db.products.find(p => p.id === act.productId);
          const supplier = db.suppliers.find(s => s.id === act.supplierId) || db.suppliers[0];
          if (product && supplier) {
            const po = db.createPurchaseOrder({
              supplierId: supplier.id,
              supplierName: supplier.name,
              items: [{ productId: product.id, productName: product.name, sku: product.sku, cost: product.cost, quantity: act.quantity, total: product.cost * act.quantity }],
              totalAmount: product.cost * act.quantity,
              status: "Draft",
              expectedDeliveryDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
              notes: act.explanation
            }, targetUserId);
            actionsExecuted.push({ type: "CREATE_PO", id: po.id, poNumber: po.poNumber, details: `Replenishment of ${act.quantity} units created.` });
          }
        } else if (act.type === "ADJUST_PRICE") {
          const product = db.products.find(p => p.id === act.productId);
          if (product) {
            const oldPrice = product.price;
            db.updateProduct(product.id, { price: Number(act.newPrice) }, targetUserId);
            actionsExecuted.push({ type: "ADJUST_PRICE", productId: product.id, oldPrice, newPrice: Number(act.newPrice), details: `Updated pricing to $${act.newPrice}.` });
          }
        } else if (act.type === "SEND_EMAIL") {
          const supplier = db.suppliers.find(s => s.id === act.supplierId) || db.suppliers[0];
          actionsExecuted.push({ type: "SEND_EMAIL", recipient: "orders@" + supplier.name.toLowerCase().replace(/[^a-z0-9]/g, "") + ".com", details: `Supplier notification dispatched.` });
        }
      }
    }
    
    res.json({
      success: true,
      engineUsed: process.env.GROQ_API_KEY || process.env.NGROQ_API_KEY ? "Groq LLaMA 3.3 Agent Core" : "Gemini 3.5 Flash Agent Core",
      reasoningSteps: agentResponse.reasoningSteps || [],
      actionsPlanned: agentResponse.actionsPlanned || [],
      actionsExecuted
    });
  } catch (error: any) {
    console.log("Agentic Run Status: Switching to offline demo agent fallback.");
    return executeAgenticFallback("Offline Demo Agent Core (API Quota Limit Fallback)");
  }
});

// API: AI BI EXECUTIVE HEALTH REPORT
app.get("/api/ai/bi", async (req, res) => {
  const stats = db.getInventoryStats();
  const products = db.products.map(p => ({ name: p.name, stock: p.stock, minStock: p.minStock, cost: p.cost, price: p.price, status: p.status }));
  const hasKey = hasValidLLMKey();

  const systemInstruction = `You are an expert enterprise business intelligence advisor specializing in supply chain optimization, margin pricing, and inventory management.`;
  const biPrompt = `Provide a comprehensive Enterprise Business Intelligence Audit & Forecasting executive report.
ERP Database metrics:
- Total Products tracked: ${stats.totalProducts}
- Inventory Asset Value: $${stats.inventoryValue}
- Expected Retail Turnover: $${stats.retailWorth}
- EOD Revenues: $${stats.totalRevenue}
- Realized profit: $${stats.totalProfit}
- Stock list status: ${JSON.stringify(products)}

Produce a crisp executive assessment formatted in standard corporate markdown containing:
1. "SWOT ANALYSIS OF RECENT STANDINGS" (Identify fast and dead stock)
2. "DEMAND FORECASTING" (Predict shortages or seasonal demand)
3. "PRICING & DISCOUNT RECOMMENDATIONS" (How to optimize inventory space and maximize margin)
4. "SUPPLY CHAIN STRATEGY" (Fulfillment warnings, restocking suggestions)

Keep it high impact, expert-grade, and realistic.`;

  const sendMockReport = () => {
    const fallbackReport = `### 📊 AI Business Intelligence Executive Report (LOCAL DEMO & QUOTA FALLBACK MODE)

#### 1. 📈 SWOT Analysis
*   **Strengths**: Strong capital efficiency in High-Performance Servers with a realized margin of 36% ($1,799 profit per unit).
*   **Weaknesses**: Zero stock of iPhone 15 Pros causing a missed revenue opportunity.
*   **Opportunities**: Rapidly liquidate expired thermal paste to restore warehouse slot capacities.
*   **Threats**: Expiry of lithium battery packs on 2026-08-15 could result in write-downs if not distributed.

#### 2. 🔮 Demand Forecasting
*   **Mobile Devices**: Expected 20% spike in enterprise contracts next quarter. Prompt replenishment of iPhone stock is critical.
*   **Peripherals**: Keychron K2 keyboards are moving steadily; maintain current safety buffers.

#### 3. 🏷️ Pricing & Margin Recommendations
*   *Arctic MX-4 (Expired)*: Write-down and recycle.
*   *Dell 27" Monitors (Low stock)*: Slightly increase margin by 5% to slow sales velocity until replenishment PO-2026-0003 arrives.

#### 4. ⛓️ Supply Chain Action Plan
*   Execute immediate check-in for PO-2026-0003 (Dell Monitors) to prevent stockout.
*   Upgrade Pacific Gadgets Ltd rating if their upcoming iPhone delivery arrives ahead of schedule.`;
    res.json({ report: fallbackReport });
  };

  if (!hasKey) {
    sendMockReport();
    return;
  }

  try {
    const text = await generateLLMCompletion(systemInstruction, biPrompt);
    res.json({ report: text });
  } catch (error: any) {
    console.log("AI BI Executive Report Status: Switched to cached analytics executive report fallback.");
    sendMockReport();
  }
});


// Bootstrapping Vite / Production Assets
async function startServer() {
  // Initialize MySQL connection for role-based authentication storage
  await initMySQL();

  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in DEVELOPMENT mode with Vite Middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in PRODUCTION mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`InventoryAI full-stack server running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Failed to start full-stack server:", err);
});
