import { Injectable, CanActivate, ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';

const otpRequestCounts = new Map<string, { count: number; resetAt: number }>();

@Injectable()
export class OtpThrottleGuard implements CanActivate {
  private readonly maxRequests = 3;
  private readonly windowMs = 60_000;

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const phone = request.body?.phone;
    if (!phone) return true;

    const now = Date.now();
    const record = otpRequestCounts.get(phone);

    if (!record || now > record.resetAt) {
      otpRequestCounts.set(phone, { count: 1, resetAt: now + this.windowMs });
      return true;
    }

    if (record.count >= this.maxRequests) {
      throw new HttpException(
        `OTP rate limit exceeded. Max ${this.maxRequests} requests per minute.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    record.count++;
    return true;
  }
}
