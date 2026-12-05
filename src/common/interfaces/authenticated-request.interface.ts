import type { Request } from 'express';

export interface AuthenticatedUser {
  id: number;
  email: string;
  role: string;
  vendorId?: number | null;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
  requestId?: string;
}
