export interface RateLimitConfig {
  windowMs: number;
  maxAttempts: number;
}

interface AttemptBucket {
  count: number;
  resetAt: number;
}

export class LoginRateLimiter {
  private buckets = new Map<string, AttemptBucket>();
  private windowMs: number;
  private maxAttempts: number;

  constructor(config: RateLimitConfig = { windowMs: 60_000, maxAttempts: 5 }) {
    this.windowMs = config.windowMs;
    this.maxAttempts = config.maxAttempts;
  }

  public check(key: string, now: number = Date.now()): { allowed: boolean; retryAfterSeconds: number; remaining: number } {
    const existing = this.buckets.get(key);
    if (!existing || now >= existing.resetAt) {
      return { allowed: true, retryAfterSeconds: 0, remaining: this.maxAttempts };
    }

    if (existing.count >= this.maxAttempts) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      return { allowed: false, retryAfterSeconds, remaining: 0 };
    }

    return {
      allowed: true,
      retryAfterSeconds: 0,
      remaining: Math.max(0, this.maxAttempts - existing.count),
    };
  }

  public recordFailure(key: string, now: number = Date.now()): { blocked: boolean; retryAfterSeconds: number } {
    const existing = this.buckets.get(key);
    if (!existing || now >= existing.resetAt) {
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      return { blocked: 1 >= this.maxAttempts, retryAfterSeconds: Math.ceil(this.windowMs / 1000) };
    }

    existing.count += 1;
    this.buckets.set(key, existing);
    const blocked = existing.count >= this.maxAttempts;
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { blocked, retryAfterSeconds };
  }

  public reset(key: string): void {
    this.buckets.delete(key);
  }
}
