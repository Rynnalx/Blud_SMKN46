<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations for BLUD SMK Negeri 46 PostgreSQL database.
     */
    public function up(): void
    {
        // 1. Departments (RPL, DKV, AKL, MP, BR)
        Schema::create('departments', function (Blueprint $table) {
            $table->id();
            $table->string('code', 10)->unique();
            $table->string('name', 100);
            $table->text('description')->nullable();
            $table->timestamps();
        });

        // 2. Classes (RPL 1, RPL 2, etc.)
        Schema::create('school_classes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('department_id')->constrained('departments')->cascadeOnDelete();
            $table->string('name', 50);
            $table->timestamps();
            $table->unique(['department_id', 'name']);
        });

        // 3. Users (Kaprog & Siswa)
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);
            $table->string('email', 150)->unique();
            $table->string('nis', 30)->nullable()->unique();
            $table->string('password');
            $table->enum('role', ['kaprog', 'siswa'])->default('siswa');
            $table->foreignId('department_id')->constrained('departments')->restrictOnDelete();
            $table->foreignId('class_id')->nullable()->constrained('school_classes')->nullOnDelete();
            $table->boolean('is_active')->default(true);
            $table->boolean('must_change_password')->default(true);
            $table->rememberToken();
            $table->timestamps();

            $table->index(['department_id', 'role', 'is_active']);
        });

        // 4. Products (Mug, Baju, Tumbler)
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150);
            $table->string('slug', 150)->unique();
            $table->foreignId('department_id')->constrained('departments')->restrictOnDelete();
            $table->decimal('base_price', 12, 2); // e.g. 25000, 75000, 45000
            $table->decimal('blud_allocation_per_unit', 12, 2)->default(5000.00); // Rp5.000 included in base_price
            $table->text('description');
            $table->string('image_path', 255)->nullable();
            $table->boolean('is_active')->default(true);
            $table->jsonb('options_config')->nullable();
            $table->timestamps();

            $table->index(['department_id', 'is_active']);
        });

        // 5. File Attachments (Private file metadata)
        Schema::create('file_attachments', function (Blueprint $table) {
            $table->id();
            $table->string('original_name', 255);
            $table->string('mime_type', 100);
            $table->unsignedBigInteger('size_bytes');
            $table->string('storage_path', 255);
            $table->enum('file_category', ['design', 'payment_proof']);
            $table->string('uploader_identifier', 100);
            $table->unsignedBigInteger('order_id')->nullable();
            $table->timestamps();

            $table->index(['order_id', 'file_category']);
        });

        // 6. Orders
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_number', 50)->unique();
            $table->string('tracking_token', 64)->unique(); // Secure unguessable random token
            $table->foreignId('department_id')->constrained('departments')->restrictOnDelete();
            $table->foreignId('student_id')->constrained('users')->restrictOnDelete();
            $table->string('buyer_name', 100);
            $table->string('buyer_phone', 30);
            $table->text('buyer_address')->nullable();
            $table->text('buyer_notes')->nullable();
            $table->decimal('total_product_value', 14, 2); // sum of items subtotals
            $table->decimal('total_blud_allocation', 14, 2); // Rp5.000 * total quantity
            $table->decimal('student_earnings', 14, 2); // totalProductValue - totalBludAllocation
            $table->enum('payment_method', ['qris', 'bca_transfer']);
            $table->enum('payment_status', ['awaiting_payment', 'awaiting_verification', 'verified', 'rejected', 'refunded'])->default('awaiting_payment');
            $table->enum('order_status', ['awaiting_payment', 'awaiting_confirmation', 'processing', 'ready_for_pickup', 'in_delivery', 'completed', 'cancelled'])->default('awaiting_payment');
            $table->foreignId('payment_proof_file_id')->nullable()->constrained('file_attachments')->nullOnDelete();
            $table->text('payment_proof_rejected_reason')->nullable();
            $table->text('refund_reason')->nullable();
            $table->timestamp('refunded_at')->nullable();
            $table->string('refunded_by', 100)->nullable();
            $table->timestamps();

            $table->index(['department_id', 'payment_status', 'order_status']);
            $table->index(['student_id', 'payment_status']);
        });

        // 7. Order Items (Snapshot table)
        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->restrictOnDelete();
            $table->string('product_name', 150);
            $table->decimal('base_price_snapshot', 12, 2);
            $table->decimal('unit_price_snapshot', 12, 2);
            $table->decimal('blud_allocation_snapshot', 12, 2)->default(5000.00);
            $table->integer('quantity');
            $table->decimal('subtotal', 14, 2);
            $table->decimal('blud_subtotal', 14, 2);
            $table->jsonb('selected_options_snapshot')->nullable();
            $table->foreignId('custom_design_file_id')->nullable()->constrained('file_attachments')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index('order_id');
        });

        // 8. Catalog Audit Logs
        Schema::create('catalog_audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('product_name', 150);
            $table->foreignId('actor_id')->constrained('users')->restrictOnDelete();
            $table->string('actor_name', 100);
            $table->string('actor_role', 50);
            $table->string('action', 50); // e.g. update_price, update_options
            $table->jsonb('old_value');
            $table->jsonb('new_value');
            $table->timestamps();

            $table->index(['product_id', 'created_at']);
        });

        // 9. Order Status History
        Schema::create('order_status_history', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('from_status', 50);
            $table->string('to_status', 50);
            $table->string('actor_name', 100);
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index('order_id');
        });

        // 10. Payment Status History
        Schema::create('payment_status_history', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('from_status', 50);
            $table->string('to_status', 50);
            $table->string('actor_name', 100);
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index('order_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('payment_status_history');
        Schema::dropIfExists('order_status_history');
        Schema::dropIfExists('catalog_audit_logs');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('file_attachments');
        Schema::dropIfExists('products');
        Schema::dropIfExists('users');
        Schema::dropIfExists('school_classes');
        Schema::dropIfExists('departments');
    }
};
