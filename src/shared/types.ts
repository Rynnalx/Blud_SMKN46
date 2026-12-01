export type DepartmentCode = 'RPL' | 'DKV' | 'AKL' | 'MP' | 'BR';

export type UserRole = 'kaprog' | 'siswa';

export type PaymentStatus = 
  | 'awaiting_payment' 
  | 'awaiting_verification' 
  | 'verified' 
  | 'rejected' 
  | 'refunded';

export type OrderStatus = 
  | 'awaiting_payment' 
  | 'awaiting_confirmation' 
  | 'processing' 
  | 'ready_for_pickup' 
  | 'in_delivery' 
  | 'completed' 
  | 'cancelled';

export interface Department {
  id: number;
  code: DepartmentCode;
  name: string;
  description: string;
}

export interface SchoolClass {
  id: number;
  departmentId: number;
  name: string; // e.g. "RPL 1", "RPL 2"
}

export interface User {
  id: number;
  name: string;
  email: string;
  nis?: string;
  role: UserRole;
  departmentId: number;
  departmentCode: DepartmentCode;
  classId?: number;
  className?: string;
  isActive: boolean;
  mustChangePassword?: boolean;
  createdAt: string;
}

export interface ProductOptionValue {
  id: string;
  label: string;
  priceAdjustment: number; // in IDR (e.g. 5000)
}

export interface ProductOption {
  id: string;
  name: string; // e.g. "Ukuran", "Warna", "Finishing Grafir"
  required: boolean;
  values: ProductOptionValue[];
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  departmentId: number;
  departmentCode: DepartmentCode;
  basePrice: number; // e.g. 25000 for Mug, 75000 for Baju, 45000 for Tumbler
  bludAllocationPerUnit: number; // fixed 5000 included in base price
  description: string;
  imageUrl: string;
  isActive: boolean;
  options: ProductOption[];
  createdAt: string;
  updatedAt: string;
}

export interface SelectedOption {
  optionId: string;
  optionName: string;
  valueId: string;
  valueLabel: string;
  priceAdjustment: number;
}

export interface OrderItemSnapshot {
  id?: number;
  productId: number;
  productName: string;
  basePriceSnapshot: number;
  unitPriceSnapshot: number; // basePrice + sum(options)
  bludAllocationSnapshot: number; // 5000 per unit
  quantity: number;
  subtotal: number; // unitPriceSnapshot * quantity
  bludSubtotal: number; // bludAllocationSnapshot * quantity
  selectedOptions: SelectedOption[];
  customDesignFileId?: number;
  customDesignFileName?: string;
  notes?: string;
}

export interface Order {
  id: number;
  orderNumber: string; // e.g. "BLUD-46-20261026-001"
  trackingToken: string; // secure random unguessable token
  departmentId: number;
  departmentCode: DepartmentCode;
  studentId: number;
  studentName: string;
  studentEmail: string;
  studentNis?: string;
  buyerName: string;
  buyerPhone: string;
  buyerNotes?: string;
  buyerAddress?: string;
  totalProductValue: number; // sum of item subtotals
  totalBludAllocation: number; // Rp5.000 * total quantity
  studentEarnings: number; // totalProductValue - totalBludAllocation
  paymentMethod: 'qris' | 'bca_transfer';
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  paymentProofFileId?: number;
  paymentProofUrl?: string;
  paymentProofRejectedReason?: string;
  refundReason?: string;
  refundedAt?: string;
  refundedBy?: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItemSnapshot[];
}

export interface CatalogAuditLog {
  id: number;
  productId: number;
  productName: string;
  actorId: number;
  actorName: string;
  actorRole: string;
  action: 'create' | 'update_price' | 'update_options' | 'toggle_status';
  oldValue: Record<string, unknown>;
  newValue: Record<string, unknown>;
  createdAt: string;
}

export interface OrderStatusHistory {
  id: number;
  orderId: number;
  fromStatus: OrderStatus;
  toStatus: OrderStatus;
  actorName: string;
  notes?: string;
  createdAt: string;
}

export interface PaymentStatusHistory {
  id: number;
  orderId: number;
  fromStatus: PaymentStatus;
  toStatus: PaymentStatus;
  actorName: string;
  notes?: string;
  createdAt: string;
}
