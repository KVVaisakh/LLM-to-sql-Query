import { Request, Response, NextFunction } from 'express';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  const message = err instanceof Error ? err.message : 'An unexpected error occurred.';
  console.error('[Error]', message);
  res.status(500).json({ error: message });
}
