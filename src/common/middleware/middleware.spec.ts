import { EventEmitter } from 'node:events';
import type { Response } from 'express';
import type { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';
import { HttpLoggerMiddleware } from './http-logger.middleware';
import { RateLimitMiddleware } from './rate-limit.middleware';
import { RequestIdMiddleware } from './request-id.middleware';
import { SecurityHeadersMiddleware } from './security-headers.middleware';

function createMockResponse() {
  const headers = new Map<string, string>();
  const emitter = new EventEmitter();
  const statusFn = jest.fn();
  const jsonFn = jest.fn();

  const res = {
    statusCode: 200,
    setHeader: jest.fn((name: string, value: string) => {
      headers.set(name.toLowerCase(), value);
    }),
    getHeader: jest.fn((name: string) => headers.get(name.toLowerCase())),
    removeHeader: jest.fn((name: string) => {
      headers.delete(name.toLowerCase());
    }),
    status: statusFn,
    json: jsonFn,
    on: (event: string, listener: (...args: unknown[]) => void) =>
      emitter.on(event, listener),
    emit: (event: string, ...args: unknown[]) => emitter.emit(event, ...args),
  };

  statusFn.mockReturnValue(res);
  jsonFn.mockReturnValue(res);

  return { res, headers, statusFn, jsonFn };
}

describe('Common Middlewares', () => {
  describe('RequestIdMiddleware', () => {
    const middleware = new RequestIdMiddleware();

    it('reuses valid incoming x-request-id header', () => {
      const req = {
        headers: { 'x-request-id': 'req-12345' },
      } as unknown as AuthenticatedRequest;
      const { res, headers } = createMockResponse();
      const next = jest.fn();

      middleware.use(req, res as unknown as Response, next);

      expect(req.requestId).toBe('req-12345');
      expect(headers.get('x-request-id')).toBe('req-12345');
      expect(next).toHaveBeenCalledTimes(1);
    });

    it('generates a UUID when x-request-id is missing', () => {
      const req = { headers: {} } as unknown as AuthenticatedRequest;
      const { res, headers } = createMockResponse();
      const next = jest.fn();

      middleware.use(req, res as unknown as Response, next);

      expect(req.requestId).toBeDefined();
      expect(req.requestId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      );
      expect(headers.get('x-request-id')).toBe(req.requestId);
      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe('SecurityHeadersMiddleware', () => {
    it('sets standard security headers and removes X-Powered-By', () => {
      const middleware = new SecurityHeadersMiddleware();
      const req = {} as unknown as AuthenticatedRequest;
      const { res, headers } = createMockResponse();
      const next = jest.fn();

      middleware.use(req, res as unknown as Response, next);

      expect(res.removeHeader).toHaveBeenCalledWith('X-Powered-By');
      expect(headers.get('x-content-type-options')).toBe('nosniff');
      expect(headers.get('x-frame-options')).toBe('DENY');
      expect(headers.get('referrer-policy')).toBe('no-referrer');
      expect(headers.get('x-xss-protection')).toBe('0');
      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe('RateLimitMiddleware', () => {
    it('allows requests up to the limit and blocks excess requests with 429', () => {
      const middleware = new RateLimitMiddleware({
        jwtSecret: '',
        apiKey: '',
        requestTimeoutMs: 30000,
        rateLimitTtlMs: 60000,
        rateLimitMax: 2,
      });

      const makeReq = () =>
        ({
          ip: '127.0.0.1',
          url: '/api/users',
          originalUrl: '/api/users',
          requestId: 'req-rate-test',
          headers: {},
        }) as unknown as AuthenticatedRequest;

      const next1 = jest.fn();
      const mock1 = createMockResponse();
      middleware.use(makeReq(), mock1.res as unknown as Response, next1);
      expect(next1).toHaveBeenCalledTimes(1);
      expect(mock1.headers.get('x-ratelimit-remaining')).toBe('1');

      const next2 = jest.fn();
      const mock2 = createMockResponse();
      middleware.use(makeReq(), mock2.res as unknown as Response, next2);
      expect(next2).toHaveBeenCalledTimes(1);
      expect(mock2.headers.get('x-ratelimit-remaining')).toBe('0');

      const next3 = jest.fn();
      const mock3 = createMockResponse();
      middleware.use(makeReq(), mock3.res as unknown as Response, next3);
      expect(next3).not.toHaveBeenCalled();
      expect(mock3.statusFn).toHaveBeenCalledWith(429);
      expect(mock3.headers.get('retry-after')).toBeDefined();
      expect(mock3.jsonFn).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          path: '/api/users',
          requestId: 'req-rate-test',
        }),
      );
    });
  });

  describe('HttpLoggerMiddleware', () => {
    it('calls next and logs on response finish', () => {
      const middleware = new HttpLoggerMiddleware();
      const req = {
        method: 'GET',
        url: '/api',
        originalUrl: '/api',
        ip: '127.0.0.1',
        requestId: 'req-log-test',
        headers: {},
      } as unknown as AuthenticatedRequest;
      const { res } = createMockResponse();
      const next = jest.fn();

      middleware.use(req, res as unknown as Response, next);
      expect(next).toHaveBeenCalledTimes(1);

      expect(() => res.emit('finish')).not.toThrow();
    });
  });
});
