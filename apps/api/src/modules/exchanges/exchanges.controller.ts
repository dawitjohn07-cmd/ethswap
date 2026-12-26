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
import { CancelExchangeInput, cancelExchangeSchema } from '@ethswap/contracts';
import {
  AuthUser,
  CurrentUser,
  RequestId,
  RequireCapabilities,
} from '../../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ExchangesService } from './exchanges.service';

@ApiTags('Exchanges')
@Controller('exchanges')
export class ExchangesController {
  constructor(private readonly exchangesService: ExchangesService) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query('status') status?: string,
  ) {
    return this.exchangesService.listForMember(user.id, status);
  }

  @Get(':id')
  getById(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.exchangesService.getById(id, user.id, user.role);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @RequireCapabilities('exchange:participate')
  cancel(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(cancelExchangeSchema)) body: CancelExchangeInput,
    @RequestId() requestId: string,
  ) {
    return this.exchangesService.cancelExchange(
      id,
      user.id,
      body.reason,
      requestId,
    );
  }

  @Post(':id/confirm-completion')
  @HttpCode(HttpStatus.OK)
  @RequireCapabilities('exchange:participate')
  confirmCompletion(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @RequestId() requestId: string,
  ) {
    return this.exchangesService.confirmCompletion(
      id,
      user.id,
      user.status,
      requestId,
    );
  }
}
