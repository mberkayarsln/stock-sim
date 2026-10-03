import { Body, Controller, Delete, Get, HttpCode, Patch, Post, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from '../common/auth/supabase-auth.guard';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../common/auth/authenticated-user';
import { UserService } from './user.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';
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

  @Delete()
  @HttpCode(204)
  async deleteAccount(@CurrentUser() user: AuthenticatedUser, @Body() dto: DeleteAccountDto): Promise<void> {
    await this.users.deleteAccount(user.id!, user.supabaseId, dto.appleAuthorizationCode);
  }

  @Post('onboarding-done')
  @HttpCode(204)
  async onboardingDone(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    await this.users.markFirstRunDone(user.id!, 'onboarding');
  }

  @Post('tour-done')
  @HttpCode(204)
  async tourDone(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    await this.users.markFirstRunDone(user.id!, 'tour');
  }
}
