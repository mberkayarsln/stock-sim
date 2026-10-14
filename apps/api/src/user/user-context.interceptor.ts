import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { AuthenticatedUser } from '../common/auth/authenticated-user';
import { UserService } from './user.service';

@Injectable()
export class UserContextInterceptor implements NestInterceptor {
  constructor(private readonly users: UserService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const request = context.switchToHttp().getRequest();
    const user = request.user as AuthenticatedUser | undefined;
    if (user?.supabaseId && !user.id) {
      const { id } = await this.users.ensureUser(user.supabaseId, user.email, {
        firstName: user.firstName,
        lastName: user.lastName,
      }, user.guest);
      user.id = id;
    }
    return next.handle();
  }
}
