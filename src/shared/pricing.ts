import { SelectedOption } from './types';

export const BLUD_ALLOCATION_PER_UNIT = 5000;
export const STUDENT_SALES_TARGET = 150000;

/**
 * Calculates unit price:
 * basePrice + sum of active selected option price adjustments.
 * Note: BLUD cost of Rp5.000 is ALREADY included in the basePrice and MUST NOT be added again.
 */
export function calculateUnitPrice(
  basePrice: number,
  selectedOptions: Pick<SelectedOption, 'priceAdjustment'>[] = []
): number {
  if (basePrice < 0) {
    throw new Error('Harga dasar produk tidak boleh negatif');
  }
  const optionsExtra = selectedOptions.reduce(
    (sum, opt) => sum + (Number(opt.priceAdjustment) || 0),
    0
  );
  return basePrice + optionsExtra;
}

/**
 * Calculates item subtotal: unitPrice * quantity
 */
export function calculateItemSubtotal(unitPrice: number, quantity: number): number {
  if (quantity < 1 || !Number.isInteger(quantity)) {
    throw new Error('Kuantitas produk harus bilangan bulat positif minimal 1');
  }
  return unitPrice * quantity;
}

/**
 * Calculates item BLUD allocation: Rp5.000 * quantity
 */
export function calculateItemBludAllocation(quantity: number): number {
  if (quantity < 1 || !Number.isInteger(quantity)) {
    throw new Error('Kuantitas produk harus bilangan bulat positif minimal 1');
  }
  return BLUD_ALLOCATION_PER_UNIT * quantity;
}

/**
 * Calculates order totals:
 * - totalProductValue: sum of all item subtotals
 * - totalBludAllocation: sum of all items' BLUD allocations
 * - studentEarnings: totalProductValue - totalBludAllocation
 * Note: Shipping fee is handled outside BLUD and is NOT included in total or omzet!
 */
export function calculateOrderTotals(items: { subtotal: number; quantity: number }[]): {
  totalProductValue: number;
  totalBludAllocation: number;
  studentEarnings: number;
  totalQuantity: number;
} {
  let totalProductValue = 0;
  let totalQuantity = 0;

  for (const item of items) {
    totalProductValue += item.subtotal;
    totalQuantity += item.quantity;
  }

  const totalBludAllocation = totalQuantity * BLUD_ALLOCATION_PER_UNIT;
  const studentEarnings = totalProductValue - totalBludAllocation;

  return {
    totalProductValue,
    totalBludAllocation,
    studentEarnings,
    totalQuantity,
  };
}

/**
 * Format currency to Indonesian Rupiah standard
 */
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
