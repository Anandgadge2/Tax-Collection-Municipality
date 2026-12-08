import { NextResponse } from "next/server";

interface RateLimitEntry {
  timestamps: number[];
}

const globalStore = globalThis as unknown as {
  __rateLimitMap?: Map<string, RateLimitEntry>;
};

const store = globalStore.__rateLimitMap ?? new Map<string, RateLimitEntry>();
if (!globalStore.__rateLimitMap) {
  globalStore.__rateLimitMap = store;
}

export interface RateLimitConfig {
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  headers: Record<string, string>;
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return req.headers.get("x-real-ip") || "127.0.0.1";
}

export function checkRateLimit(
  key: string,
  config: RateLimitConfig
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - config.windowMs;
  const entry = store.get(key) ?? { timestamps: [] };

  // Sliding window: prune expired timestamps
  entry.timestamps = entry.timestamps.filter((ts) => ts > windowStart);

  const allowed = entry.timestamps.length < config.limit;
  if (allowed) {
    entry.timestamps.push(now);
    store.set(key, entry);
  }

  const remaining = Math.max(0, config.limit - entry.timestamps.length);
  const oldest = entry.timestamps[0] ?? now;
  const resetAt = Math.ceil((oldest + config.windowMs) / 1000);

  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(config.limit),
    "X-RateLimit-Remaining": String(remaining),
    "X-RateLimit-Reset": String(resetAt),
  };

  return {
    allowed,
    limit: config.limit,
    remaining,
    resetAt,
    headers,
  };
}

export function enforceRateLimit(
  req: Request,
  routeKey: string,
  config: RateLimitConfig = { limit: 60, windowMs: 60_000 }
): { blockedResponse: NextResponse | null; headers: Record<string, string> } {
  const ip = getClientIp(req);
  const result = checkRateLimit(`${routeKey}:${ip}`, config);

  if (!result.allowed) {
    const retryAfter = Math.max(
      1,
      result.resetAt - Math.floor(Date.now() / 1000)
    );
    return {
      blockedResponse: NextResponse.json(
        {
          error: "Too many requests. Please slow down and try again shortly.",
          retryAfterSeconds: retryAfter,
        },
        {
          status: 429,
          headers: {
            ...result.headers,
            "Retry-After": String(retryAfter),
          },
        }
      ),
      headers: result.headers,
    };
  }

  return { blockedResponse: null, headers: result.headers };
}
