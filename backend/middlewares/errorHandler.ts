import { NextFunction, Request, Response } from 'express';

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void> | void,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message });
    return;
  }

  if (err && typeof err === 'object' && 'name' in err) {
    const errObj = err as { name?: string; code?: number; message?: string };
    if (errObj.name === 'ValidationError') {
      res.status(400).json({ message: errObj.message || 'Dữ liệu không hợp lệ' });
      return;
    }
    if (errObj.code === 11000) {
      res.status(409).json({ message: 'Bản ghi bị trùng lặp đã tồn tại' });
      return;
    }
    if (errObj.name === 'MulterError') {
      res.status(400).json({ message: errObj.message || 'Tải tệp lên thất bại' });
      return;
    }
  }

  const message = err instanceof Error ? err.message : 'Lỗi máy chủ nội bộ';
  console.error('[API Error]', err);
  res.status(500).json({ message });
}
