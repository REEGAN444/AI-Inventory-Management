export enum UserRole {
  SUPER_ADMIN = "Super Admin",
  ADMIN = "Admin",
  MANAGER = "Manager",
  SALES_STAFF = "Sales Staff",
  WAREHOUSE_STAFF = "Warehouse Staff",
  PURCHASE_STAFF = "Purchase Staff",
  SUPPLIER = "Supplier",
  CUSTOMER = "Customer"
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  status: "Active" | "Inactive";
}

export interface Category {
  id: string;
  name: string;
  description: string;
  code: string;
}

export interface Brand {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string;
  categoryId: string;
  brand: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  maxStock: number;
  unit: string;
  barcode: string;
  qrCode: string;
  imageUrl?: string;
  expiryDate?: string;
  batchNumber?: string;
  warehouseLocation: string;
  gstRate: number; // e.g. 18 for 18%
  status: "In Stock" | "Low Stock" | "Out of Stock" | "Damaged" | "Expired";
  variants?: string[];
  notes?: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  type: "IN" | "OUT" | "TRANSFER" | "ADJUSTMENT" | "DAMAGE" | "EXPIRED";
  quantity: number;
  sourceWarehouse: string;
  destinationWarehouse: string;
  userId: string;
  userName: string;
  timestamp: string;
  reason: string;
  batchNumber?: string;
}

export interface SalesItem {
  productId: string;
  productName: string;
  sku: string;
  price: number;
  quantity: number;
  tax: number;
  discount: number;
  total: number;
}

export interface SalesOrder {
  id: string;
  invoiceNumber: string;
  customerId?: string;
  customerName: string;
  items: SalesItem[];
  subtotal: number;
  taxTotal: number;
  discountTotal: number;
  grandTotal: number;
  paymentMethod: "Cash" | "Card" | "UPI" | "NetBanking" | "Credit";
  paymentStatus: "Paid" | "Pending" | "Refunded";
  timestamp: string;
  salesPersonId: string;
  salesPersonName: string;
  status: "Completed" | "Returned" | "Cancelled";
  notes?: string;
}

export interface PurchaseItem {
  productId: string;
  productName: string;
  sku: string;
  cost: number;
  quantity: number;
  total: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  items: PurchaseItem[];
  totalAmount: number;
  status: "Draft" | "Pending Approval" | "Approved" | "Ordered" | "Received" | "Cancelled";
  orderDate: string;
  expectedDeliveryDate: string;
  actualDeliveryDate?: string;
  paymentStatus: "Unpaid" | "Partially Paid" | "Paid";
  trackingNumber?: string;
  notes?: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  rating: number; // 1-5
  status: "Active" | "Inactive";
  paymentTerms: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  loyaltyPoints: number;
  creditLimit: number;
  status: "Active" | "Inactive";
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: "low_stock" | "expiry" | "payment" | "delivery" | "approval" | "system";
  timestamp: string;
  read: boolean;
  refId?: string; // product ID, PO ID, or invoice ID
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string;
  details: string;
  ipAddress: string;
  timestamp: string;
}

export interface WorkflowLog {
  id: string;
  timeOfDay: "Morning" | "Afternoon" | "Evening" | "AI_Forecaster";
  timestamp: string;
  status: "Success" | "Failed";
  actionsExecuted: string[];
  summary: string;
  emailsGenerated: {
    to: string;
    subject: string;
    body: string;
  }[];
}

export interface SystemSettings {
  companyName: string;
  companyAddress: string;
  companyEmail: string;
  companyPhone: string;
  currency: string; // e.g. "USD", "INR", "EUR"
  taxName: string; // e.g. "GST", "VAT"
  defaultTaxRate: number; // e.g. 18
  primaryWarehouse: string;
  secondaryWarehouse: string;
  autoRestockingEnabled: boolean;
  themeMode: "light" | "dark";
}

export interface AIChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: string;
  actionTriggered?: {
    type: string;
    payload: any;
  };
}
