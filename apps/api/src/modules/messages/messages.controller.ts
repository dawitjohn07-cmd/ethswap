import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  CreateExchangeMessageInput,
  createExchangeMessageSchema,
} from '@ethswap/contracts';
import {
  AuthUser,
  CurrentUser,
  RequireCapabilities,
} from '../../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { MessagesService } from './messages.service';

@ApiTags('Messages')
@Controller('exchanges/:exchangeId/messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get()
  list(
    @Param('exchangeId') exchangeId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.messagesService.listMessages(exchangeId, user.id, user.role);
  }

  @Post()
  @RequireCapabilities('exchange:participate')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  send(
    @Param('exchangeId') exchangeId: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createExchangeMessageSchema))
    body: CreateExchangeMessageInput,
  ) {
    return this.messagesService.sendMessage(
      exchangeId,
      user.id,
      user.status,
      body.body,
    );
  }
}
