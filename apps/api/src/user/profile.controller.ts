import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from '../common/auth/supabase-auth.guard';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../common/auth/authenticated-user';
import { UserService } from './user.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ProfileView } from './profile.view';

@Controller('me')
@UseGuards(SupabaseAuthGuard)
export class ProfileController {
  constructor(private readonly users: UserService) {}

  @Get()
  getProfile(@CurrentUser() user: AuthenticatedUser): Promise<ProfileView> {
    return this.users.getProfile(user.id!);
  }

  @Patch()
  updateProfile(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateProfileDto): Promise<ProfileView> {
    return this.users.updateProfile(user.id!, dto);
  }
}
