import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateUnitPrice,
  calculateItemSubtotal,
  calculateItemBludAllocation,
  calculateOrderTotals,
  BLUD_ALLOCATION_PER_UNIT,
  STUDENT_SALES_TARGET,
} from './pricing';
import {
  canTransitionOrderToProcessing,
  isEligibleForRefund,
  doesOrderCountForValidOmzet,
  calculateTargetProgress,
} from './orderRules';
import { selectAutomaticSeller, StudentCandidate } from './sellerMatcher';

test('calculateUnitPrice correctly includes options and preserves base price', () => {
  // Mug standard (Rp25.000) with Magic Mug option (+Rp12.000)
  const basePrice = 25000;
  const options = [{ priceAdjustment: 12000 }];
  const unitPrice = calculateUnitPrice(basePrice, options);
  assert.equal(unitPrice, 37000);
});

test('calculateItemSubtotal and calculateItemBludAllocation handle multiple units', () => {
  const unitPrice = 75000; // Baju
  const quantity = 3;
  const subtotal = calculateItemSubtotal(unitPrice, quantity);
  const blud = calculateItemBludAllocation(quantity);

  assert.equal(subtotal, 225000);
  assert.equal(blud, 15000); // 3 * 5000
  assert.equal(BLUD_ALLOCATION_PER_UNIT, 5000);
});

test('calculateOrderTotals separates total product value and BLUD allocation cleanly without shipping fee', () => {
  const items = [
    { subtotal: 50000, quantity: 2 }, // 2 mugs
    { subtotal: 90000, quantity: 2 }, // 2 tumblers
  ];
  const totals = calculateOrderTotals(items);

  assert.equal(totals.totalProductValue, 140000);
  assert.equal(totals.totalQuantity, 4);
  assert.equal(totals.totalBludAllocation, 20000); // 4 * 5000
  assert.equal(totals.studentEarnings, 120000); // 140000 - 20000
});

test('canTransitionOrderToProcessing enforces payment verification rule', () => {
  assert.equal(canTransitionOrderToProcessing('awaiting_payment'), false);
  assert.equal(canTransitionOrderToProcessing('awaiting_verification'), false);
  assert.equal(canTransitionOrderToProcessing('rejected'), false);
  assert.equal(canTransitionOrderToProcessing('refunded'), false);
  assert.equal(canTransitionOrderToProcessing('verified'), true);
});

test('isEligibleForRefund allows only verified non-refunded orders', () => {
  const unverified = isEligibleForRefund('awaiting_verification', 'awaiting_confirmation');
  assert.equal(unverified.eligible, false);

  const alreadyRefunded = isEligibleForRefund('refunded', 'cancelled');
  assert.equal(alreadyRefunded.eligible, false);

  const valid = isEligibleForRefund('verified', 'processing');
  assert.equal(valid.eligible, true);
});

test('doesOrderCountForValidOmzet only counts verified payments', () => {
  assert.equal(doesOrderCountForValidOmzet('awaiting_payment'), false);
  assert.equal(doesOrderCountForValidOmzet('awaiting_verification'), false);
  assert.equal(doesOrderCountForValidOmzet('rejected'), false);
  assert.equal(doesOrderCountForValidOmzet('refunded'), false);
  assert.equal(doesOrderCountForValidOmzet('verified'), true);
});

test('calculateTargetProgress accurately computes Rp150.000 target', () => {
  const progress50 = calculateTargetProgress(75000, STUDENT_SALES_TARGET);
  assert.equal(progress50.percentage, 50);
  assert.equal(progress50.isAchieved, false);
  assert.equal(progress50.remainingToTarget, 75000);

  const progress100 = calculateTargetProgress(160000, STUDENT_SALES_TARGET);
  assert.equal(progress100.percentage, 100);
  assert.equal(progress100.isAchieved, true);
  assert.equal(progress100.remainingToTarget, 0);
});

test('selectAutomaticSeller chooses eligible active student with lowest valid omzet', () => {
  const candidates: StudentCandidate[] = [
    { id: 1, name: 'Siswa A', email: 'a@belajar.id', departmentId: 1, isActive: true, validOmzet: 100000 },
    { id: 2, name: 'Siswa B', email: 'b@belajar.id', departmentId: 1, isActive: true, validOmzet: 25000 },
    { id: 3, name: 'Siswa C', email: 'c@belajar.id', departmentId: 1, isActive: true, validOmzet: 75000 },
    { id: 4, name: 'Siswa D', email: 'd@belajar.id', departmentId: 1, isActive: false, validOmzet: 0 }, // inactive
    { id: 5, name: 'Siswa E', email: 'e@belajar.id', departmentId: 2, isActive: true, validOmzet: 0 }, // diff dept
  ];

  const selected = selectAutomaticSeller(candidates, 1);
  assert.ok(selected);
  assert.equal(selected.id, 2);
  assert.equal(selected.name, 'Siswa B');
});

test('selectAutomaticSeller handles ties with fair selection', () => {
  const candidates: StudentCandidate[] = [
    { id: 10, name: 'Tie 1', email: 't1@belajar.id', departmentId: 1, isActive: true, validOmzet: 50000 },
    { id: 11, name: 'Tie 2', email: 't2@belajar.id', departmentId: 1, isActive: true, validOmzet: 50000 },
  ];

  // Deterministic randomFn: 0.8 selects second index (floor(0.8 * 2) = 1)
  const selected = selectAutomaticSeller(candidates, 1, () => 0.8);
  assert.ok(selected);
  assert.equal(selected.id, 11);
});

test('selectAutomaticSeller returns null when no eligible active students exist', () => {
  const candidates: StudentCandidate[] = [
    { id: 1, name: 'Nonaktif', email: 'non@belajar.id', departmentId: 1, isActive: false, validOmzet: 0 },
  ];
  const selected = selectAutomaticSeller(candidates, 1);
  assert.equal(selected, null);
});
