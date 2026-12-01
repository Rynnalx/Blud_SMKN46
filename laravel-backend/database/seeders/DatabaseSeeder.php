<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the BLUD SMK Negeri 46 initial database.
     */
    public function run(): void
    {
        // 1. Seed 5 Departments
        $departments = [
            ['id' => 1, 'code' => 'RPL', 'name' => 'Rekayasa Perangkat Lunak', 'description' => 'Aplikasi web & sistem digital'],
            ['id' => 2, 'code' => 'DKV', 'name' => 'Desain Komunikasi Visual', 'description' => 'Desain grafis & merchandise cetak'],
            ['id' => 3, 'code' => 'AKL', 'name' => 'Akuntansi & Keuangan Lembaga', 'description' => 'Tata kelola keuangan & audit bisnis'],
            ['id' => 4, 'code' => 'MP', 'name' => 'Manajemen Perkantoran', 'description' => 'Administrasi & pelayanan bisnis'],
            ['id' => 5, 'code' => 'BR', 'name' => 'Bisnis Retail', 'description' => 'Pemasaran ritel modern & merchandising'],
        ];
        DB::table('departments')->insertOrIgnore($departments);

        // 2. Seed Classes
        $classes = [
            ['id' => 1, 'department_id' => 1, 'name' => 'XII RPL 1'],
            ['id' => 2, 'department_id' => 1, 'name' => 'XII RPL 2'],
            ['id' => 3, 'department_id' => 2, 'name' => 'XII DKV 1'],
            ['id' => 4, 'department_id' => 2, 'name' => 'XII DKV 2'],
            ['id' => 5, 'department_id' => 3, 'name' => 'XII AKL 1'],
            ['id' => 6, 'department_id' => 3, 'name' => 'XII AKL 2'],
            ['id' => 7, 'department_id' => 4, 'name' => 'XII MP 1'],
            ['id' => 8, 'department_id' => 4, 'name' => 'XII MP 2'],
            ['id' => 9, 'department_id' => 5, 'name' => 'XII BR 1'],
            ['id' => 10, 'department_id' => 5, 'name' => 'XII BR 2'],
        ];
        DB::table('school_classes')->insertOrIgnore($classes);

        // 3. Exactly 5 initial Kaprog accounts (No super admin, temporary password must be changed on first login)
        $kaprogs = [
            [
                'id' => 1,
                'name' => 'Budi Santoso, S.Kom (Kaprog RPL)',
                'email' => 'kaprog.rpl@smkn46.sch.id',
                'password' => Hash::make('kaprog46rpl!'),
                'role' => 'kaprog',
                'department_id' => 1,
                'is_active' => true,
                'must_change_password' => true,
                'created_at' => now(),
            ],
            [
                'id' => 2,
                'name' => 'Dewi Lestari, S.Sn (Kaprog DKV)',
                'email' => 'kaprog.dkv@smkn46.sch.id',
                'password' => Hash::make('kaprog46dkv!'),
                'role' => 'kaprog',
                'department_id' => 2,
                'is_active' => true,
                'must_change_password' => true,
                'created_at' => now(),
            ],
            [
                'id' => 3,
                'name' => 'Rahmat Hidayat, S.E (Kaprog AKL)',
                'email' => 'kaprog.akl@smkn46.sch.id',
                'password' => Hash::make('kaprog46akl!'),
                'role' => 'kaprog',
                'department_id' => 3,
                'is_active' => true,
                'must_change_password' => true,
                'created_at' => now(),
            ],
            [
                'id' => 4,
                'name' => 'Siti Nurhaliza, M.Pd (Kaprog MP)',
                'email' => 'kaprog.mp@smkn46.sch.id',
                'password' => Hash::make('kaprog46mp!'),
                'role' => 'kaprog',
                'department_id' => 4,
                'is_active' => true,
                'must_change_password' => true,
                'created_at' => now(),
            ],
            [
                'id' => 5,
                'name' => 'Agus Pratama, S.E (Kaprog BR)',
                'email' => 'kaprog.br@smkn46.sch.id',
                'password' => Hash::make('kaprog46br!'),
                'role' => 'kaprog',
                'department_id' => 5,
                'is_active' => true,
                'must_change_password' => true,
                'created_at' => now(),
            ],
        ];
        DB::table('users')->insertOrIgnore($kaprogs);

        // 4. Initial Students with @belajar.id and NIS
        $students = [
            [
                'id' => 6,
                'name' => 'Ananda Putra',
                'email' => 'ananda.rpl@belajar.id',
                'nis' => '22001',
                'password' => Hash::make('22001'),
                'role' => 'siswa',
                'department_id' => 1,
                'class_id' => 1,
                'is_active' => true,
                'must_change_password' => true,
                'created_at' => now(),
            ],
            [
                'id' => 7,
                'name' => 'Bima Satria',
                'email' => 'bima.rpl@belajar.id',
                'nis' => '22002',
                'password' => Hash::make('22002'),
                'role' => 'siswa',
                'department_id' => 1,
                'class_id' => 2,
                'is_active' => true,
                'must_change_password' => true,
                'created_at' => now(),
            ],
            [
                'id' => 8,
                'name' => 'Citra Amelia',
                'email' => 'citra.dkv@belajar.id',
                'nis' => '22003',
                'password' => Hash::make('22003'),
                'role' => 'siswa',
                'department_id' => 2,
                'class_id' => 3,
                'is_active' => true,
                'must_change_password' => true,
                'created_at' => now(),
            ],
        ];
        DB::table('users')->insertOrIgnore($students);

        // 5. Initial Products with Rp5.000 BLUD Allocation Included
        $products = [
            [
                'id' => 1,
                'name' => 'Mug Custom Keramik SMKN 46',
                'slug' => 'mug-custom-keramik',
                'department_id' => 2,
                'base_price' => 25000.00,
                'blud_allocation_per_unit' => 5000.00,
                'description' => 'Mug keramik premium tahan panas dengan hasil cetak grafis custom beresolusi tinggi.',
                'image_path' => 'products/mug.jpg',
                'is_active' => true,
                'options_config' => json_encode([
                    [
                        'id' => 'mug_type',
                        'name' => 'Tipe Mug',
                        'values' => [
                            ['id' => 'white_std', 'label' => 'Keramik Putih Glossy Standard', 'priceAdjustment' => 0],
                            ['id' => 'magic_mug', 'label' => 'Magic Mug Bunglon (Reaksi Panas)', 'priceAdjustment' => 12000],
                        ],
                    ],
                ]),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'id' => 2,
                'name' => 'Baju Custom Heavy Cotton DTF/Bordir',
                'slug' => 'baju-custom-heavy-cotton',
                'department_id' => 1,
                'base_price' => 75000.00,
                'blud_allocation_per_unit' => 5000.00,
                'description' => 'T-shirt heavy cotton premium tanpa jahitan samping dengan sablon DTF atau bordir.',
                'image_path' => 'products/baju.jpg',
                'is_active' => true,
                'options_config' => json_encode([
                    [
                        'id' => 'size',
                        'name' => 'Ukuran Kaos',
                        'values' => [
                            ['id' => 's', 'label' => 'Ukuran S', 'priceAdjustment' => 0],
                            ['id' => 'm', 'label' => 'Ukuran M', 'priceAdjustment' => 0],
                            ['id' => 'l', 'label' => 'Ukuran L', 'priceAdjustment' => 0],
                            ['id' => 'xl', 'label' => 'Ukuran XL', 'priceAdjustment' => 5000],
                            ['id' => 'xxl', 'label' => 'Ukuran XXL', 'priceAdjustment' => 10000],
                        ],
                    ],
                ]),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'id' => 3,
                'name' => 'Tumbler Stainless Vacuum Laser Grafir',
                'slug' => 'tumbler-stainless-laser-grafir',
                'department_id' => 5,
                'base_price' => 45000.00,
                'blud_allocation_per_unit' => 5000.00,
                'description' => 'Tumbler stainless double-wall 500ml tahan dingin/panas 12 jam dengan grafir laser.',
                'image_path' => 'products/tumbler.jpg',
                'is_active' => true,
                'options_config' => json_encode([
                    [
                        'id' => 'finish_sides',
                        'name' => 'Finishing Grafir Laser',
                        'values' => [
                            ['id' => 'one_side', 'label' => 'Laser Grafir 1 Sisi', 'priceAdjustment' => 0],
                            ['id' => 'two_sides', 'label' => 'Laser Grafir 2 Sisi Bolak-Balik', 'priceAdjustment' => 10000],
                        ],
                    ],
                ]),
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ];
        DB::table('products')->insertOrIgnore($products);
    }
}
