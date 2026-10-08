import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { tokenSubject } from './request-subject';

interface TrackedRequest {
  ip?: string;
  headers: Record<string, string | string[] | undefined>;
}

@Injectable()
export class UserThrottlerGuard extends ThrottlerGuard {
  override canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') return Promise.resolve(true);
    return super.canActivate(context);
  }

  protected override getTracker(req: Record<string, unknown>): Promise<string> {
    const { headers, ip } = req as unknown as TrackedRequest;
    const authorization = headers.authorization;
    const subject = tokenSubject(Array.isArray(authorization) ? authorization[0] : authorization);
    return Promise.resolve(subject ? `user:${subject}` : `ip:${ip ?? 'unknown'}`);
  }
}
