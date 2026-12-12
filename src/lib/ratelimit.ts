import "server-only";

import { Ratelimit, type Duration } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

interface LimitResult {
  success: boolean;
  remaining: number;
  reset: number;
}

interface MemoryEntry {
  count: number;
  reset: number;
}

const globalStore = globalThis as typeof globalThis & {
  __topupRateLimiters?: Map<string, Ratelimit>;
  __topupMemoryLimits?: Map<string, MemoryEntry>;
  __topupRateLimitWarned?: boolean;
  __topupRedis?: Redis;
};

function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) return null;

  if (!globalStore.__topupRedis) {
    globalStore.__topupRedis = new Redis({ url, token });
  }

  return globalStore.__topupRedis;
}

function memoryLimit(
  key: string,
  limit: number,
  windowMs: number,
): LimitResult {
  const now = Date.now();
  if (!globalStore.__topupMemoryLimits) {
    globalStore.__topupMemoryLimits = new Map();
  }

  const store = globalStore.__topupMemoryLimits;
  const current = store.get(key);

  if (!current || current.reset <= now) {
    const next = { count: 1, reset: now + windowMs };
    store.set(key, next);

    if (store.size > 5000) {
      for (const [entryKey, entry] of store) {
        if (entry.reset <= now) store.delete(entryKey);
      }
    }

    return { success: true, remaining: limit - 1, reset: next.reset };
  }

  current.count += 1;
  return {
    success: current.count <= limit,
    remaining: Math.max(0, limit - current.count),
    reset: current.reset,
  };
}

async function checkLimit(
  name: string,
  identifier: string,
  limit: number,
  window: Duration,
  windowMs: number,
  failClosed = false,
): Promise<LimitResult> {
  const enforceFailClosed = failClosed && process.env.NODE_ENV === "production";
  const redis = getRedis();

  // Fallback in-memory hanya untuk development atau saat Upstash belum diisi.
  // Pada serverless, fallback ini tidak konsisten antar instance.
  if (!redis) {
    if (enforceFailClosed) {
      console.error("Upstash wajib aktif untuk rate limit login admin di production.");
      return { success: false, remaining: 0, reset: Date.now() + windowMs };
    }

    if (!globalStore.__topupRateLimitWarned) {
      console.warn(
        "Upstash belum dikonfigurasi. Rate limit memakai fallback in-memory.",
      );
      globalStore.__topupRateLimitWarned = true;
    }
    return memoryLimit(`${name}:${identifier}`, limit, windowMs);
  }

  try {
    if (!globalStore.__topupRateLimiters) {
      globalStore.__topupRateLimiters = new Map();
    }

    const cacheKey = `${name}:${limit}:${window}`;
    let limiter = globalStore.__topupRateLimiters.get(cacheKey);

    if (!limiter) {
      limiter = new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(limit, window),
        prefix: `topup:${name}`,
        analytics: false,
      });
      globalStore.__topupRateLimiters.set(cacheKey, limiter);
    }

    return await limiter.limit(identifier);
  } catch (error) {
    console.error("Rate limit Upstash gagal.", error);
    if (enforceFailClosed) {
      return { success: false, remaining: 0, reset: Date.now() + windowMs };
    }
    return memoryLimit(`${name}:${identifier}`, limit, windowMs);
  }
}

export function limitOrderCreation(identifier: string) {
  return checkLimit("order-create", identifier, 5, "1 m", 60_000);
}

export function limitOrderLookup(identifier: string) {
  return checkLimit("order-lookup", identifier, 30, "1 m", 60_000);
}

export function limitAdminLogin(identifier: string) {
  return checkLimit("admin-login", identifier, 5, "10 m", 600_000, true);
}
