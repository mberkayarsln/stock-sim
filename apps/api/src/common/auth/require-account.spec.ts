import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { AccountRequiredGuard } from './require-account';

const contextFor = (user: unknown) => ({ switchToHttp: () => ({ getRequest: () => ({ user }) }) }) as unknown as ExecutionContext;

describe('AccountRequiredGuard', () => {
  const guard = new AccountRequiredGuard();

  it('lets account holders through', () => {
    expect(guard.canActivate(contextFor({ supabaseId: 's', email: 'a@b.c', guest: false }))).toBe(true);
  });

  it('rejects guests with ACCOUNT_REQUIRED', () => {
    expect(() => guard.canActivate(contextFor({ supabaseId: 's', email: null, guest: true }))).toThrow(ForbiddenException);
  });
});
