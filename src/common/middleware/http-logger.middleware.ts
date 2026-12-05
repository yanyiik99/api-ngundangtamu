import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';

@Injectable()
export class HttpLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    const startedAt = Date.now();

    res.on('finish', () => {
      const durationMs = Date.now() - startedAt;
      const statusCode = res.statusCode;
      const payload = JSON.stringify({
        requestId: req.requestId,
        method: req.method,
        url: req.originalUrl || req.url,
        statusCode,
        contentLength: res.getHeader('content-length') ?? 0,
        durationMs,
        ip: req.ip || req.socket?.remoteAddress,
      });

      if (statusCode >= 500) {
        this.logger.error(payload);
      } else if (statusCode >= 400) {
        this.logger.warn(payload);
      } else {
        this.logger.log(payload);
      }
    });

    next();
  }
}
