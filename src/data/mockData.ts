import { Category, Brand, Supplier, Customer, Product, SalesOrder, PurchaseOrder, AuditLog, AppNotification, User, UserRole, SystemSettings } from "../types";

export const mockUsers: User[] = [
  { id: "U001", name: "Sarah Jenkins", email: "sarah.admin@inventoryai.com", role: UserRole.SUPER_ADMIN, status: "Active" },
  { id: "U002", name: "David Miller", email: "david.mgr@inventoryai.com", role: UserRole.MANAGER, status: "Active" },
  { id: "U003", name: "Alex Wong", email: "alex.sales@inventoryai.com", role: UserRole.SALES_STAFF, status: "Active" },
  { id: "U004", name: "Elena Rostova", email: "elena.wh@inventoryai.com", role: UserRole.WAREHOUSE_STAFF, status: "Active" },
  { id: "U005", name: "Marcus Thompson", email: "marcus.pur@inventoryai.com", role: UserRole.PURCHASE_STAFF, status: "Active" },
  { id: "U006", name: "REEGAN", email: "reeganrock81@gmail.com", role: UserRole.SUPER_ADMIN, status: "Active" }
];

export const mockCategories: Category[] = [
  { id: "CAT01", name: "Enterprise Hardware", description: "Servers, networking gear, and enterprise computers", code: "HW" },
  { id: "CAT02", name: "Mobile Devices", description: "Smartphones, tablets, and handheld devices", code: "MOB" },
  { id: "CAT03", name: "Peripherals", description: "Monitors, keyboards, mice, and desk accessories", code: "PER" },
  { id: "CAT04", name: "Office Furniture", description: "Ergonomic chairs, standing desks, and conference gear", code: "FURN" },
  { id: "CAT05", name: "Consumables & Accessories", description: "Cables, storage drives, thermal paste, and batteries", code: "CONS" }
];

export const mockSuppliers: Supplier[] = [
  { id: "SUP01", name: "Apex Tech Distributors", contactName: "Robert Vance", email: "robert@apextech.com", phone: "+1 (555) 019-2831", address: "100 Innovation Way, San Jose, CA", rating: 4.8, status: "Active", paymentTerms: "Net 30" },
  { id: "SUP02", name: "Global Office Logistics", contactName: "Linda Croft", email: "linda@globallogistics.com", phone: "+1 (555) 014-9922", address: "450 Supply Chain Blvd, Chicago, IL", rating: 4.2, status: "Active", paymentTerms: "Net 15" },
  { id: "SUP03", name: "Pacific Gadgets Ltd", contactName: "Kenji Sato", email: "sato@pacificgadgets.jp", phone: "+81 3-5555-0143", address: "2-1-1 Nihonbashi, Chuo-ku, Tokyo", rating: 4.5, status: "Active", paymentTerms: "Net 45" },
  { id: "SUP04", name: "Consumable Depot Corp", contactName: "Gary Gable", email: "gary@consumabledepot.com", phone: "+1 (555) 018-7744", address: "89 Industrial Pkwy, Austin, TX", rating: 3.9, status: "Active", paymentTerms: "COD" }
];

export const mockCustomers: Customer[] = [
  { id: "CUST01", name: "Acme Corporation", email: "procurement@acme.com", phone: "+1 (555) 012-3456", address: "123 Industrial Way, New York, NY", loyaltyPoints: 1250, creditLimit: 50000, status: "Active" },
  { id: "CUST02", name: "Initech LLC", email: "bill.l@initech.com", phone: "+1 (555) 014-7890", address: "4120 Freemont Ave, Austin, TX", loyaltyPoints: 450, creditLimit: 20000, status: "Active" },
  { id: "CUST03", name: "Hooli Inc", email: "richard@hooli.xyz", phone: "+1 (555) 016-5511", address: "500 Silicon Valley Blvd, Palo Alto, CA", loyaltyPoints: 3400, creditLimit: 150000, status: "Active" },
  { id: "CUST04", name: "Cyberdyne Systems", email: "miles.dyson@cyberdyne.com", phone: "+1 (555) 019-9000", address: "1984 Skynet Lane, Los Angeles, CA", loyaltyPoints: 850, creditLimit: 30000, status: "Active" }
];

export const mockProducts: Product[] = [
  {
    id: "PROD01",
    sku: "HW-SRV-M3-001",
    name: "Enterprise Blade Server Gen11",
    description: "High-density compute blade server equipped with 64-core AMD EPYC processor, 256GB ECC RAM, and 2TB NVMe SSD.",
    categoryId: "CAT01",
    brand: "ApexCompute",
    price: 4999,
    cost: 3200,
    stock: 12,
    minStock: 5,
    maxStock: 30,
    unit: "Units",
    barcode: "840192837461",
    qrCode: "QR_HW_SRV_M3_001",
    imageUrl: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=400",
    batchNumber: "BATCH-2026-X8",
    warehouseLocation: "Aisle A, Shelf 3, Bin 12",
    gstRate: 18,
    status: "In Stock",
    variants: ["256GB RAM", "512GB RAM"],
    notes: "Requires standard datacenter server rack mount."
  },
  {
    id: "PROD02",
    sku: "MOB-PHN-AP15",
    name: "iPhone 15 Pro Enterprise 256GB",
    description: "Titanium casing smartphone with A17 Pro chip, customized business MDM security profile, and triple camera setup.",
    categoryId: "CAT02",
    brand: "Apple",
    price: 1199,
    cost: 850,
    stock: 0,
    minStock: 10,
    maxStock: 50,
    unit: "Units",
    barcode: "190198066522",
    qrCode: "QR_MOB_PHN_AP15",
    imageUrl: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400",
    batchNumber: "BATCH-AAPL-15",
    warehouseLocation: "Secure Locker Room, Bin 4",
    gstRate: 18,
    status: "Out of Stock",
    variants: ["Space Black", "Natural Titanium"],
    notes: "High value secure asset. Keep locked."
  },
  {
    id: "PROD03",
    sku: "PER-MON-DE27",
    name: "UltraSharp 27\" 4K USB-C Hub Monitor",
    description: "IPD display with 99% sRGB, integrated USB-C RJ45 ethernet docking, and 90W power delivery.",
    categoryId: "CAT03",
    brand: "Dell",
    price: 549,
    cost: 380,
    stock: 3,
    minStock: 8,
    maxStock: 25,
    unit: "Units",
    barcode: "884116345678",
    qrCode: "QR_PER_MON_DE27",
    imageUrl: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=400",
    batchNumber: "BATCH-DELL-MON",
    warehouseLocation: "Aisle B, Shelf 1, Bin 5",
    gstRate: 12,
    status: "Low Stock",
    variants: ["Standard", "With Soundbar"],
    notes: "Fragile screen. Fragile orientation."
  },
  {
    id: "PROD04",
    sku: "FURN-CHR-SG01",
    name: "Gesture Ergonomic Task Chair",
    description: "Premium office chair supporting multi-posture shifts, customizable 3D armrests, and dynamic back lumbar support.",
    categoryId: "CAT04",
    brand: "Steelcase",
    price: 1249,
    cost: 820,
    stock: 15,
    minStock: 4,
    maxStock: 20,
    unit: "Units",
    barcode: "792348512390",
    qrCode: "QR_FURN_CHR_SG01",
    imageUrl: "https://images.unsplash.com/photo-1580481072645-022f9a6dbf27?w=400",
    batchNumber: "BATCH-SC-GEST",
    warehouseLocation: "Furniture Warehouse, Zone A",
    gstRate: 18,
    status: "In Stock",
    variants: ["Black Leather", "Platinum Blue Fabric"],
    notes: "Comes fully assembled."
  },
  {
    id: "PROD05",
    sku: "CONS-DRV-SAM1T",
    name: "Samsung T7 Portable SSD 1TB",
    description: "USB 3.2 Gen 2 external solid-state drive, shock-resistant aluminum body, reading speeds up to 1050 MB/s.",
    categoryId: "CAT05",
    brand: "Samsung",
    price: 129,
    cost: 85,
    stock: 45,
    minStock: 15,
    maxStock: 100,
    unit: "Units",
    barcode: "887276412345",
    qrCode: "QR_CONS_DRV_SAM1T",
    imageUrl: "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400",
    batchNumber: "BATCH-SST7-09",
    warehouseLocation: "Aisle C, Shelf 2, Bin 1",
    gstRate: 18,
    status: "In Stock",
    variants: ["1TB", "2TB"],
    notes: "Small form factor, check security tallies."
  },
  {
    id: "PROD06",
    sku: "CONS-BAT-RE4P",
    name: "Industrial Li-Ion Rechargeable Battery Cell",
    description: "4-pack 18650 industrial cells with 3400mAh rating, built-in protection PCB circuit, ideal for backup devices.",
    categoryId: "CAT05",
    brand: "Panasonic",
    price: 39,
    cost: 22,
    stock: 2,
    minStock: 20,
    maxStock: 200,
    unit: "Packs",
    barcode: "4902704123908",
    qrCode: "QR_CONS_BAT_RE4P",
    imageUrl: "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=400",
    expiryDate: "2026-08-15", // Expiring soon!
    batchNumber: "BATCH-PANA-2024",
    warehouseLocation: "Hazardous Materials Cabinet B",
    gstRate: 28,
    status: "Low Stock",
    variants: ["4-Pack", "10-Pack"],
    notes: "Store in temperature-controlled room below 25C."
  },
  {
    id: "PROD07",
    sku: "PER-KEY-KC02",
    name: "Keychron K2 Wireless Keyboard",
    description: "Compact 84-key RGB backlight mechanical keyboard, compatible with Mac and Windows, Gateron G Pro switches.",
    categoryId: "CAT03",
    brand: "Keychron",
    price: 99,
    cost: 60,
    stock: 28,
    minStock: 10,
    maxStock: 60,
    unit: "Units",
    barcode: "4895242301912",
    qrCode: "QR_PER_KEY_KC02",
    imageUrl: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=400",
    batchNumber: "BATCH-KC-K2B",
    warehouseLocation: "Aisle B, Shelf 2, Bin 14",
    gstRate: 12,
    status: "In Stock",
    variants: ["Brown Switch", "Red Switch", "Blue Switch"],
    notes: "Hot-swappable model."
  },
  {
    id: "PROD08",
    sku: "CONS-TP-MX4G",
    name: "MX-4 High Performance Thermal Paste (4g)",
    description: "Carbon micro-particles based high thermal conductivity compound for coolers and processors.",
    categoryId: "CAT05",
    brand: "Arctic",
    price: 12,
    cost: 6,
    stock: 140,
    minStock: 25,
    maxStock: 300,
    unit: "Tubes",
    barcode: "0872767003450",
    qrCode: "QR_CONS_TP_MX4G",
    imageUrl: "https://images.unsplash.com/photo-1591405351990-4726e331f141?w=400",
    expiryDate: "2026-02-10", // Expired!
    batchNumber: "BATCH-ARC-MX4",
    warehouseLocation: "Aisle C, Shelf 1, Bin 18",
    gstRate: 18,
    status: "Expired",
    notes: "Do not issue for live builds, schedule for return or disposal."
  }
];

export const mockSalesOrders: SalesOrder[] = [
  {
    id: "SO001",
    invoiceNumber: "INV-2026-0001",
    customerId: "CUST01",
    customerName: "Acme Corporation",
    items: [
      { productId: "PROD01", productName: "Enterprise Blade Server Gen11", sku: "HW-SRV-M3-001", price: 4999, quantity: 2, tax: 1799.64, discount: 500, total: 11297.64 },
      { productId: "PROD03", productName: "UltraSharp 27\" 4K USB-C Hub Monitor", sku: "PER-MON-DE27", price: 549, quantity: 3, tax: 197.64, discount: 0, total: 1844.64 }
    ],
    subtotal: 11645,
    taxTotal: 1997.28,
    discountTotal: 500,
    grandTotal: 13142.28,
    paymentMethod: "NetBanking",
    paymentStatus: "Paid",
    timestamp: "2026-07-02T10:15:00-07:00",
    salesPersonId: "U003",
    salesPersonName: "Alex Wong",
    status: "Completed",
    notes: "Enterprise deployment package, delivered to New York Hub."
  },
  {
    id: "SO002",
    invoiceNumber: "INV-2026-0002",
    customerId: "CUST02",
    customerName: "Initech LLC",
    items: [
      { productId: "PROD04", productName: "Gesture Ergonomic Task Chair", sku: "FURN-CHR-SG01", price: 1249, quantity: 4, tax: 899.28, discount: 200, total: 5695.28 },
      { productId: "PROD07", productName: "Keychron K2 Wireless Keyboard", sku: "PER-KEY-KC02", price: 99, quantity: 5, tax: 59.4, discount: 0, total: 554.4 }
    ],
    subtotal: 5491,
    taxTotal: 958.68,
    discountTotal: 200,
    grandTotal: 6249.68,
    paymentMethod: "Card",
    paymentStatus: "Paid",
    timestamp: "2026-07-03T14:30:00-07:00",
    salesPersonId: "U003",
    salesPersonName: "Alex Wong",
    status: "Completed",
    notes: "New office fit-out package."
  },
  {
    id: "SO003",
    invoiceNumber: "INV-2026-0003",
    customerId: "CUST03",
    customerName: "Hooli Inc",
    items: [
      { productId: "PROD05", productName: "Samsung T7 Portable SSD 1TB", sku: "CONS-DRV-SAM1T", price: 129, quantity: 15, tax: 348.3, discount: 150, total: 2133.3 }
    ],
    subtotal: 1935,
    taxTotal: 348.3,
    discountTotal: 150,
    grandTotal: 2133.3,
    paymentMethod: "Credit",
    paymentStatus: "Pending",
    timestamp: "2026-07-04T11:00:00-07:00",
    salesPersonId: "U003",
    salesPersonName: "Alex Wong",
    status: "Completed",
    notes: "Deliver to headquarters, Silicon Valley."
  }
];

export const mockPurchaseOrders: PurchaseOrder[] = [
  {
    id: "PO001",
    poNumber: "PO-2026-0001",
    supplierId: "SUP01",
    supplierName: "Apex Tech Distributors",
    items: [
      { productId: "PROD01", productName: "Enterprise Blade Server Gen11", sku: "HW-SRV-M3-001", cost: 3200, quantity: 5, total: 16000 }
    ],
    totalAmount: 16000,
    status: "Received",
    orderDate: "2026-06-15T09:00:00-07:00",
    expectedDeliveryDate: "2026-06-25T18:00:00-07:00",
    actualDeliveryDate: "2026-06-24T14:20:00-07:00",
    paymentStatus: "Paid",
    trackingNumber: "APX982736154",
    notes: "Restocking of high performance blade servers."
  },
  {
    id: "PO002",
    poNumber: "PO-2026-0002",
    supplierId: "SUP03",
    supplierName: "Pacific Gadgets Ltd",
    items: [
      { productId: "PROD02", productName: "iPhone 15 Pro Enterprise 256GB", sku: "MOB-PHN-AP15", cost: 850, quantity: 20, total: 17000 }
    ],
    totalAmount: 17000,
    status: "Pending Approval",
    orderDate: "2026-07-04T15:45:00-07:00",
    expectedDeliveryDate: "2026-07-15T18:00:00-07:00",
    paymentStatus: "Unpaid",
    notes: "Urgent enterprise shipment. Auto-restock triggered because of zero stock."
  },
  {
    id: "PO003",
    poNumber: "PO-2026-0003",
    supplierId: "SUP02",
    supplierName: "Global Office Logistics",
    items: [
      { productId: "PROD03", productName: "UltraSharp 27\" 4K USB-C Hub Monitor", sku: "PER-MON-DE27", cost: 380, quantity: 10, total: 3800 }
    ],
    totalAmount: 3800,
    status: "Approved",
    orderDate: "2026-07-03T11:00:00-07:00",
    expectedDeliveryDate: "2026-07-10T18:00:00-07:00",
    paymentStatus: "Partially Paid",
    trackingNumber: "TRK-GOL-81239",
    notes: "Monitor levels replenishing."
  }
];

export const mockNotifications: AppNotification[] = [
  { id: "NT001", title: "Out of Stock Warning", message: "iPhone 15 Pro Enterprise 256GB is completely out of stock.", type: "low_stock", timestamp: "2026-07-04T08:00:00-07:00", read: false, refId: "PROD02" },
  { id: "NT002", title: "Critical Low Stock", message: "Industrial Li-Ion Rechargeable Battery Cell is at 2 units (Min: 20).", type: "low_stock", timestamp: "2026-07-04T09:15:00-07:00", read: false, refId: "PROD06" },
  { id: "NT003", title: "Product Expired", message: "MX-4 High Performance Thermal Paste (4g) [Batch: BATCH-ARC-MX4] expired on 2026-02-10.", type: "expiry", timestamp: "2026-07-04T10:00:00-07:00", read: true, refId: "PROD08" },
  { id: "NT004", title: "Purchase Order Draft Created", message: "Auto-restock triggered draft PO-2026-0002 for iPhones.", type: "approval", timestamp: "2026-07-04T15:46:00-07:00", read: false, refId: "PO002" }
];

export const mockAuditLogs: AuditLog[] = [
  { id: "AUD001", userId: "U001", userName: "Sarah Jenkins", userRole: UserRole.SUPER_ADMIN, action: "User Login", details: "Successful login from terminal IP 192.168.1.104", ipAddress: "192.168.1.104", timestamp: "2026-07-04T08:30:00-07:00" },
  { id: "AUD002", userId: "U001", userName: "Sarah Jenkins", userRole: UserRole.SUPER_ADMIN, action: "System Configuration Change", details: "Enabled Automatic AI Inventory Restocking", ipAddress: "192.168.1.104", timestamp: "2026-07-04T08:45:00-07:00" },
  { id: "AUD003", userId: "U004", userName: "Elena Rostova", userRole: UserRole.WAREHOUSE_STAFF, action: "Stock Adjustment", details: "Adjusted Dell Monitor stock from 5 to 3 due to panel crack in testing", ipAddress: "192.168.1.121", timestamp: "2026-07-04T13:10:00-07:00" },
  { id: "AUD004", userId: "U002", userName: "David Miller", userRole: UserRole.MANAGER, action: "Purchase Order Issued", details: "Issued PO-2026-0002 for 20 Apple iPhones to Pacific Gadgets Ltd", ipAddress: "192.168.1.105", timestamp: "2026-07-04T15:45:00-07:00" }
];

export const defaultSettings: SystemSettings = {
  companyName: "InventoryAI Global Corp",
  companyAddress: "Tech Park East, Suite 400, Seattle, WA",
  companyEmail: "support@inventoryai.com",
  companyPhone: "+1 (800) 555-0100",
  currency: "USD",
  taxName: "GST",
  defaultTaxRate: 18,
  primaryWarehouse: "Warehouse A (Main Tech)",
  secondaryWarehouse: "Warehouse B (Logistics Hub)",
  autoRestockingEnabled: true,
  themeMode: "dark"
};
