import { OrderStatus, PaymentStatus } from './types';

/**
 * Valid order status transitions map
 */
export const VALID_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  awaiting_payment: ['awaiting_confirmation', 'cancelled'],
  awaiting_confirmation: ['processing', 'cancelled'],
  processing: ['ready_for_pickup', 'cancelled'],
  ready_for_pickup: ['in_delivery', 'completed', 'cancelled'],
  in_delivery: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

/**
 * Valid payment status transitions map
 */
export const VALID_PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  awaiting_payment: ['awaiting_verification'],
  awaiting_verification: ['verified', 'rejected'],
  verified: ['refunded'],
  rejected: ['awaiting_verification'], // Buyer can re-upload rejected proof
  refunded: [],
};

/**
 * Check if order can transition to processing.
 * RULE: Pesanan TIDAK boleh diproses sebelum pembayaran diverifikasi.
 */
export function canTransitionOrderToProcessing(paymentStatus: PaymentStatus): boolean {
  return paymentStatus === 'verified';
}

/**
 * Check if order is eligible for refund.
 * RULE:
 * 1. Only full refund is supported.
 * 2. Payment status MUST be 'verified'.
 * 3. Payment status must NOT be already 'refunded'.
 */
export function isEligibleForRefund(
  paymentStatus: PaymentStatus,
  orderStatus: OrderStatus
): { eligible: boolean; reason?: string } {
  if (orderStatus === 'cancelled' && paymentStatus === 'refunded') {
    return {
      eligible: false,
      reason: 'Pesanan ini sudah pernah direfund sebelumnya.',
    };
  }
  if (paymentStatus !== 'verified') {
    return {
      eligible: false,
      reason: 'Refund hanya dapat diproses untuk pembayaran yang telah terverifikasi.',
    };
  }
  return { eligible: true };
}

/**
 * Determines if an order counts towards valid student omzet.
 * RULE:
 * 1. Payment status MUST be 'verified'.
 * 2. Order MUST NOT be 'refunded'.
 * 3. Awaiting payment, awaiting verification, rejected, or refunded DO NOT count.
 */
export function doesOrderCountForValidOmzet(
  paymentStatus: PaymentStatus
): boolean {
  return paymentStatus === 'verified';
}

/**
 * Calculates student target progress:
 * Target: Rp150.000
 * Percentage capped at 100% or unbounded depending on view.
 */
export function calculateTargetProgress(validOmzet: number, target: number = 150000): {
  target: number;
  validOmzet: number;
  percentage: number;
  isAchieved: boolean;
  remainingToTarget: number;
} {
  const percentage = target > 0 ? Math.min(100, Math.round((validOmzet / target) * 100)) : 0;
  const isAchieved = validOmzet >= target;
  const remainingToTarget = Math.max(0, target - validOmzet);

  return {
    target,
    validOmzet,
    percentage,
    isAchieved,
    remainingToTarget,
  };
}
