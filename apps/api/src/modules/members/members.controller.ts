import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { updateProfileSchema } from '@ethswap/contracts';
import {
  AuthUser,
  CurrentUser,
  Public,
  RequestId,
} from '../../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { MembersService } from './members.service';

@ApiTags('Members')
@Controller('members')
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @Get('me')
  getMe(@CurrentUser() user: AuthUser) {
    return this.membersService.getMe(user.id);
  }

  @Patch('me')
  updateMe(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(updateProfileSchema))
    body: {
      displayName?: string;
      avatarKey?: string | null;
      city?: string;
      area?: string;
      bio?: string | null;
      preferredContact?: string | null;
      notificationPreferences?: Record<string, boolean>;
    },
    @RequestId() requestId: string,
  ) {
    return this.membersService.updateMe(user.id, body, requestId);
  }

  @Post('me/deactivate')
  deactivate(@CurrentUser() user: AuthUser, @RequestId() requestId: string) {
    return this.membersService.requestDeactivation(user.id, requestId);
  }

  @Public()
  @Get(':id')
  getPublicProfile(@Param('id') id: string) {
    return this.membersService.getPublicProfile(id);
  }
}
