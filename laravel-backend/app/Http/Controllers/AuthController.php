<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        try {
            $email = Str::lower(trim((string) $request->input('email', '')));
            $rateKey = 'login:' . $request->ip() . ':' . ($email ?: 'anonymous');

            if (RateLimiter::tooManyAttempts($rateKey, 5)) {
                $seconds = RateLimiter::availableIn($rateKey);
                return response()->json([
                    'code' => 'RATE_LIMITED',
                    'retryAfterSeconds' => $seconds,
                    'message' => "Terlalu banyak percobaan login. Silakan tunggu {$seconds} detik sebelum mencoba kembali.",
                ], 429)->header('Retry-After', (string) $seconds);
            }

            $validated = $request->validate([
                'email' => ['required', 'email'],
                'password' => ['required', 'string'],
            ]);

            $user = User::where('email', Str::lower(trim($validated['email'])))->first();

            if (!$user) {
                RateLimiter::hit($rateKey, 60);
                return response()->json([
                    'code' => 'INVALID_CREDENTIALS',
                    'message' => 'Email atau password tidak valid. Silakan periksa kembali informasi login Anda.',
                ], 401);
            }

            if (!Hash::check($validated['password'], $user->password)) {
                RateLimiter::hit($rateKey, 60);
                return response()->json([
                    'code' => 'WRONG_PASSWORD',
                    'message' => 'Password yang Anda masukkan tidak sesuai. Silakan periksa kembali dan coba lagi.',
                ], 401);
            }

            if (!$user->is_active) {
                return response()->json([
                    'code' => 'ACCOUNT_INACTIVE',
                    'message' => 'Akun Anda saat ini dinonaktifkan. Silakan hubungi Kepala Program Keahlian jurusan Anda.',
                ], 403);
            }

            RateLimiter::clear($rateKey);

            // Regenerate session for Sanctum SPA stateful auth or issue token
            $token = $user->createToken('blud-spa-session')->plainTextToken;

            return response()->json([
                'message' => 'Login berhasil',
                'token' => $token,
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'departmentId' => $user->department_id,
                    'mustChangePassword' => (bool) $user->must_change_password,
                ],
            ], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'code' => 'VALIDATION_ERROR',
                'message' => 'Pastikan format email resmi valid dan kata sandi telah diisi.',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Throwable $e) {
            report($e);
            return response()->json([
                'code' => 'SERVER_ERROR',
                'message' => 'Terjadi gangguan pada server. Silakan coba beberapa saat lagi.',
            ], 500);
        }
    }

    public function changePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'newPassword' => ['required', 'string', 'min:6'],
            'confirmPassword' => ['required', 'same:newPassword'],
        ]);

        $user = $request->user();
        $user->password = Hash::make($validated['newPassword']);
        $user->must_change_password = false;
        $user->save();

        return response()->json([
            'message' => 'Kata sandi permanen berhasil diperbarui.',
        ], 200);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();
        return response()->json(['message' => 'Logout berhasil'], 200);
    }
}
