import { Injectable, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';

const MAX_REQUEST_ID_LENGTH = 128;

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    const incomingHeader = req.headers['x-request-id'];
    const rawId = Array.isArray(incomingHeader)
      ? incomingHeader[0]
      : incomingHeader;

    const trimmed = typeof rawId === 'string' ? rawId.trim() : '';
    const requestId =
      trimmed.length > 0 && trimmed.length <= MAX_REQUEST_ID_LENGTH
        ? trimmed
        : randomUUID();

    req.requestId = requestId;
    res.setHeader('x-request-id', requestId);
    next();
  }
}
