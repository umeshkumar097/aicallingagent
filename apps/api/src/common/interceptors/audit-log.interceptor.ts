import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  constructor(private prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, user, ip } = request;
    const startTime = Date.now();

    return next.handle().pipe(
      tap(() => {
        const duration = Date.now() - startTime;
        if (user) {
          this.prisma.auditLog.create({
            data: {
              action: `${method} ${url}`,
              entity: url.split('/')[1] || 'unknown',
              description: `${method} ${url} completed in ${duration}ms`,
              userId: user.id,
              organizationId: user.organizationId,
              ipAddress: ip,
              metadata: { method, duration },
            },
          }).catch(() => {});
        }
      }),
    );
  }
}
