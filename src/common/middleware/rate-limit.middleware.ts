import { HttpStatus, Inject, Injectable, NestMiddleware } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import type { NextFunction, Response } from 'express';
import { securityConfig } from '../../config/configuration';
import type { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  private readonly buckets = new Map<string, RateLimitBucket>();

  constructor(
    @Inject(securityConfig.KEY)
    private readonly config: ConfigType<typeof securityConfig>,
  ) {}

  use(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    const now = Date.now();
    this.evictExpiredBuckets(now);

    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const ttlMs = this.config.rateLimitTtlMs;
    const limit = this.config.rateLimitMax;

    let bucket = this.buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + ttlMs };
      this.buckets.set(key, bucket);
    }

    bucket.count += 1;

    const remaining = Math.max(limit - bucket.count, 0);
    const resetSeconds = Math.ceil(bucket.resetAt / 1000);

    res.setHeader('X-RateLimit-Limit', String(limit));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(resetSeconds));

    if (bucket.count > limit) {
      const retryAfterSeconds = Math.max(
        Math.ceil((bucket.resetAt - now) / 1000),
        1,
      );
      res.setHeader('Retry-After', String(retryAfterSeconds));

      return res.status(HttpStatus.TOO_MANY_REQUESTS).json({
        success: false,
        path: req.originalUrl || req.url,
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
        error: {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: 'Too many requests, please try again later',
        },
      });
    }

    next();
  }

  private evictExpiredBuckets(now: number) {
    if (this.buckets.size < 500) {
      return;
    }

    for (const [key, bucket] of this.buckets.entries()) {
      if (bucket.resetAt <= now) {
        this.buckets.delete(key);
      }
    }
  }
}
