import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CreateReportInput, createReportSchema } from '@ethswap/contracts';
import {
  AuthUser,
  CurrentUser,
  RequestId,
  RequireCapabilities,
} from '../../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ReportsService } from './reports.service';

@ApiTags('Reports')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post()
  @RequireCapabilities('report:create')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  submit(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createReportSchema)) body: CreateReportInput,
    @RequestId() requestId: string,
  ) {
    return this.reportsService.submitReport(user.id, body, requestId);
  }
}
