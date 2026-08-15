import { CallHandler, ExecutionContext, HttpException, Injectable, type NestInterceptor } from '@nestjs/common';
import type { Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { catchError, type Observable, tap, throwError } from 'rxjs';

@Injectable()
export class RequestMetrics implements NestInterceptor {
  private requests = 0;
  private errors = 0;
  private totalMs = 0;

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const started = performance.now();
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const requestId = typeof request.headers['x-request-id'] === 'string' ? request.headers['x-request-id'] : randomUUID();
    response.setHeader('x-request-id', requestId);
    const complete = (error?: unknown) => {
      const duration = performance.now() - started;
      const status = error instanceof HttpException ? error.getStatus() : error ? 500 : response.statusCode;
      this.requests++;
      this.totalMs += duration;
      if (error) this.errors++;
      response.setHeader('server-timing', `app;dur=${duration.toFixed(1)}`);
      process.stdout.write(`${JSON.stringify({ level: error ? 'error' : 'info', requestId, method: request.method, path: request.path, status, durationMs: Number(duration.toFixed(1)) })}\n`);
    };
    return next.handle().pipe(
      tap(() => complete()),
      catchError((error: unknown) => { complete(error); return throwError(() => error); }),
    );
  }

  snapshot() {
    return { requests: this.requests, errors: this.errors, averageDurationMs: this.requests ? Number((this.totalMs / this.requests).toFixed(1)) : 0 };
  }
}
