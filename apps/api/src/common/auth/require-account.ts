import { applyDecorators, CanActivate, ExecutionContext, ForbiddenException, Injectable, UseGuards } from '@nestjs/common';
import { AuthenticatedUser } from './authenticated-user';

export const ACCOUNT_REQUIRED = 'ACCOUNT_REQUIRED';

@Injectable()
export class AccountRequiredGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const user = context.switchToHttp().getRequest().user as AuthenticatedUser | undefined;
    if (!user || user.guest) {
      throw new ForbiddenException(ACCOUNT_REQUIRED);
    }
    return true;
  }
}

export function RequireAccount() {
  return applyDecorators(UseGuards(AccountRequiredGuard));
}
