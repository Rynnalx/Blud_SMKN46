<?php

namespace App\Services;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OrderService
{
    /**
     * Create order with database transaction and price snapshot.
     */
    public function createOrder(array $data): Order
    {
        return DB::transaction(function () use ($data) {
            $student = User::where('id', $data['student_id'])
                ->where('role', 'siswa')
                ->where('is_active', true)
                ->where('department_id', $data['department_id'])
                ->lockForUpdate()
                ->firstOrFail();

            $dateStr = date('Ymd');
            $randomSeq = strtoupper(Str::random(4));
            $orderNumber = "BLUD-46-{$dateStr}-" . str_pad((string)(Order::count() + 1), 3, '0', STR_PAD_LEFT);
            $trackingToken = "TRK-46-{$randomSeq}";

            $totalProductValue = 0;
            $totalBludAllocation = 0;
            $itemsToInsert = [];

            foreach ($data['items'] as $item) {
                $product = Product::where('id', $item['product_id'])
                    ->where('is_active', true)
                    ->firstOrFail();

                $quantity = max(1, (int)$item['quantity']);
                $unitPrice = $product->base_price;

                // Add active options price adjustments
                if (!empty($item['selected_options'])) {
                    foreach ($item['selected_options'] as $opt) {
                        $unitPrice += ($opt['price_adjustment'] ?? 0);
                    }
                }

                $subtotal = $unitPrice * $quantity;
                $bludSubtotal = $product->blud_allocation_per_unit * $quantity;

                $totalProductValue += $subtotal;
                $totalBludAllocation += $bludSubtotal;

                $itemsToInsert[] = [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'base_price_snapshot' => $product->base_price,
                    'unit_price_snapshot' => $unitPrice,
                    'blud_allocation_snapshot' => $product->blud_allocation_per_unit,
                    'quantity' => $quantity,
                    'subtotal' => $subtotal,
                    'blud_subtotal' => $bludSubtotal,
                    'selected_options_snapshot' => json_encode($item['selected_options'] ?? []),
                    'custom_design_file_id' => $item['custom_design_file_id'] ?? null,
                    'notes' => $item['notes'] ?? null,
                ];
            }

            $studentEarnings = $totalProductValue - $totalBludAllocation;

            $order = Order::create([
                'order_number' => $orderNumber,
                'tracking_token' => $trackingToken,
                'department_id' => $data['department_id'],
                'student_id' => $student->id,
                'buyer_name' => $data['buyer_name'],
                'buyer_phone' => $data['buyer_phone'],
                'buyer_address' => $data['buyer_address'] ?? null,
                'buyer_notes' => $data['buyer_notes'] ?? null,
                'total_product_value' => $totalProductValue,
                'total_blud_allocation' => $totalBludAllocation,
                'student_earnings' => $studentEarnings,
                'payment_method' => $data['payment_method'],
                'payment_status' => 'awaiting_payment',
                'order_status' => 'awaiting_payment',
            ]);

            foreach ($itemsToInsert as $item) {
                $item['order_id'] = $order->id;
                OrderItem::create($item);
            }

            return $order;
        });
    }

    /**
     * Verify payment with idempotency check.
     */
    public function verifyPayment(int $orderId, User $kaprog, bool $approved, ?string $rejectedReason = null): Order
    {
        return DB::transaction(function () use ($orderId, $kaprog, $approved, $rejectedReason) {
            $order = Order::where('id', $orderId)->lockForUpdate()->firstOrFail();

            if ($kaprog->department_id !== $order->department_id) {
                abort(403, 'Akses ditolak ke transaksi jurusan lain.');
            }

            if ($order->payment_status !== 'awaiting_verification') {
                abort(400, 'Hanya pembayaran dengan status menunggu verifikasi yang dapat diproses.');
            }

            if ($approved) {
                $order->payment_status = 'verified';
                $order->order_status = 'processing';
                $order->payment_proof_rejected_reason = null;
            } else {
                if (empty(trim($rejectedReason))) {
                    abort(422, 'Alasan penolakan wajib disertakan.');
                }
                $order->payment_status = 'rejected';
                $order->payment_proof_rejected_reason = trim($rejectedReason);
            }

            $order->save();
            return $order;
        });
    }

    /**
     * Process full refund with omzet correction.
     */
    public function processFullRefund(int $orderId, User $kaprog, string $reason): Order
    {
        return DB::transaction(function () use ($orderId, $kaprog, $reason) {
            $order = Order::where('id', $orderId)->lockForUpdate()->firstOrFail();

            if ($kaprog->department_id !== $order->department_id) {
                abort(403, 'Hanya kaprog jurusan terkait yang berwenang memproses refund.');
            }

            if ($order->payment_status !== 'verified') {
                abort(400, 'Refund hanya dapat diproses untuk pembayaran yang telah terverifikasi.');
            }

            if ($order->payment_status === 'refunded') {
                abort(400, 'Pesanan ini sudah pernah direfund sebelumnya.');
            }

            $order->payment_status = 'refunded';
            $order->order_status = 'cancelled';
            $order->refund_reason = trim($reason);
            $order->refunded_at = now();
            $order->refunded_by = $kaprog->name;
            $order->save();

            return $order;
        });
    }
}
