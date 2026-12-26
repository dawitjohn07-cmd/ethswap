import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ReportStatus } from '@prisma/client';
import { ResolveReportInput, resolveReportSchema } from '@ethswap/contracts';
import {
  AuthUser,
  CurrentUser,
  RequestId,
  RequireCapabilities,
} from '../../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ModerationService } from './moderation.service';

@ApiTags('Admin / Moderation')
@Controller('admin/reports')
export class ModerationController {
  constructor(private readonly moderationService: ModerationService) {}

  @Get()
  @RequireCapabilities('moderation:review')
  listQueue(
    @Query('status') status?: ReportStatus,
    @Query('priority') priority?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.moderationService.listQueue({
      status,
      priority,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
  }

  @Get(':id')
  @RequireCapabilities('moderation:review')
  getCaseDetail(@Param('id') id: string) {
    return this.moderationService.getCaseDetail(id);
  }

  @Post(':id/resolve')
  @HttpCode(HttpStatus.OK)
  @RequireCapabilities('moderation:review')
  resolve(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(resolveReportSchema)) body: ResolveReportInput,
    @RequestId() requestId: string,
  ) {
    return this.moderationService.resolveReport(
      id,
      user.id,
      user.role,
      body,
      requestId,
    );
  }
}
