import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapLoginSuccessNotification,
  mapAuthErrorToNotification,
  sanitizePublicErrorMessage,
} from './authNotifications';
import { LoginRateLimiter } from '../server/rateLimiter';

test('mapLoginSuccessNotification returns centered modal with role redirect info for active user', () => {
  const notif = mapLoginSuccessNotification({
    name: 'Budi Santoso',
    role: 'kaprog',
    mustChangePassword: false,
  });

  assert.equal(notif.type, 'success');
  assert.equal(notif.variant, 'modal');
  assert.equal(notif.title, 'Login Berhasil!');
  assert.match(notif.message, /Selamat datang kembali, Budi Santoso\. Anda berhasil masuk ke sistem BLUD SMK Negeri 46\./);
  assert.match(notif.subtext || '', /Dashboard Kaprog/);
});

test('mapLoginSuccessNotification redirects flow to mandatory password change toast when mustChangePassword is true', () => {
  const notif = mapLoginSuccessNotification({
    name: 'Dewi Lestari',
    role: 'kaprog',
    mustChangePassword: true,
  });

  assert.equal(notif.type, 'info');
  assert.equal(notif.variant, 'toast');
  assert.equal(notif.title, 'Wajib Ganti Kata Sandi Awal');
  assert.match(notif.message, /Kata sandi awal harus diganti/);
});

test('mapAuthErrorToNotification maps wrong password (401 WRONG_PASSWORD) cleanly without exposing password', () => {
  const notif = mapAuthErrorToNotification({
    status: 401,
    code: 'WRONG_PASSWORD',
  });

  assert.equal(notif.type, 'warning');
  assert.equal(notif.title, 'Password Salah');
  assert.equal(notif.message, 'Password yang Anda masukkan tidak sesuai. Silakan periksa kembali dan coba lagi.');
  assert.equal(notif.clearPassword, true);
  assert.equal(notif.focusTarget, 'password');
});

test('mapAuthErrorToNotification prevents account enumeration on unknown email (401 INVALID_CREDENTIALS)', () => {
  const notif = mapAuthErrorToNotification({
    status: 401,
    code: 'INVALID_CREDENTIALS',
  });

  assert.equal(notif.type, 'error');
  assert.equal(notif.title, 'Login Gagal');
  assert.equal(notif.message, 'Email atau password tidak valid. Silakan periksa kembali informasi login Anda.');
  assert.doesNotMatch(notif.message, /tidak terdaftar/i);
});

test('mapAuthErrorToNotification maps 403 inactive account, 422 validation, 429 rate limit, 500 server, and network error', () => {
  const inactive = mapAuthErrorToNotification({
    status: 403,
    message: 'Akun ini telah dinonaktifkan.',
  });
  assert.equal(inactive.type, 'error');
  assert.equal(inactive.title, 'Akses Akun Dinonaktifkan');

  const validation = mapAuthErrorToNotification({
    status: 422,
    message: 'Format email tidak valid.',
  });
  assert.equal(validation.type, 'warning');
  assert.equal(validation.title, 'Data Login Tidak Valid');
  assert.equal(validation.clearPassword, false);

  const rateLimited = mapAuthErrorToNotification({
    status: 429,
    retryAfterSeconds: 45,
  });
  assert.equal(rateLimited.type, 'warning');
  assert.equal(rateLimited.title, 'Terlalu Banyak Percobaan Login');
  assert.match(rateLimited.message, /45 detik/);

  const serverErr = mapAuthErrorToNotification({ status: 500 });
  assert.equal(serverErr.type, 'error');
  assert.equal(serverErr.title, 'Gangguan Server');

  const netErr = mapAuthErrorToNotification({ isNetworkError: true, status: 0 });
  assert.equal(netErr.type, 'error');
  assert.equal(netErr.title, 'Gagal Terhubung ke Server');
  assert.match(netErr.message, /Terjadi gangguan saat menghubungkan ke server/);
});

test('sanitizePublicErrorMessage strips SQL queries and stack traces', () => {
  const sanitizedSql = sanitizePublicErrorMessage('SQLSTATE[42P01]: SELECT * FROM users WHERE email = ?');
  assert.equal(sanitizedSql, 'Terjadi gangguan pada server. Silakan coba beberapa saat lagi.');

  const sanitizedStack = sanitizePublicErrorMessage('TypeError: Cannot read properties at Object.<anonymous> (/app/server.ts:45:10)');
  assert.equal(sanitizedStack, 'Terjadi gangguan pada server. Silakan coba beberapa saat lagi.');
});

test('LoginRateLimiter blocks after max failed attempts and resets on success', () => {
  const limiter = new LoginRateLimiter({ windowMs: 60_000, maxAttempts: 3 });
  const key = '127.0.0.1:kaprog@smkn46.sch.id';
  const t0 = 1_000_000;

  assert.equal(limiter.check(key, t0).allowed, true);
  limiter.recordFailure(key, t0);
  limiter.recordFailure(key, t0 + 100);
  assert.equal(limiter.check(key, t0 + 200).allowed, true);

  limiter.recordFailure(key, t0 + 300);
  const blocked = limiter.check(key, t0 + 400);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds > 0);

  // After window expires, allowed again
  assert.equal(limiter.check(key, t0 + 61_000).allowed, true);

  // Reset clears block immediately
  limiter.recordFailure(key, t0);
  limiter.recordFailure(key, t0);
  limiter.recordFailure(key, t0);
  assert.equal(limiter.check(key, t0 + 100).allowed, false);
  limiter.reset(key);
  assert.equal(limiter.check(key, t0 + 200).allowed, true);
});
