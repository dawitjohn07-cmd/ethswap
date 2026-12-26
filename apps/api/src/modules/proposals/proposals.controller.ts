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
import { Throttle } from '@nestjs/throttler';
import {
  CounterProposalInput,
  counterProposalSchema,
  CreateProposalInput,
  createProposalSchema,
} from '@ethswap/contracts';
import {
  AuthUser,
  CurrentUser,
  RequestId,
  RequireCapabilities,
} from '../../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ProposalsService } from './proposals.service';

@ApiTags('Proposals')
@Controller('proposals')
export class ProposalsController {
  constructor(private readonly proposalsService: ProposalsService) {}

  @Post()
  @RequireCapabilities('proposal:create')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createProposalSchema)) body: CreateProposalInput,
    @RequestId() requestId: string,
  ) {
    return this.proposalsService.createProposal(
      user.id,
      user.status,
      body,
      requestId,
    );
  }

  @Get('incoming')
  listIncoming(
    @CurrentUser() user: AuthUser,
    @Query('status') status?: string,
  ) {
    return this.proposalsService.listIncoming(user.id, status);
  }

  @Get('outgoing')
  listOutgoing(
    @CurrentUser() user: AuthUser,
    @Query('status') status?: string,
  ) {
    return this.proposalsService.listOutgoing(user.id, status);
  }

  @Get(':id')
  getDetail(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.proposalsService.getDetail(id, user.id, user.role);
  }

  @Post(':id/accept')
  @HttpCode(HttpStatus.OK)
  @RequireCapabilities('proposal:respond')
  accept(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @RequestId() requestId: string,
  ) {
    return this.proposalsService.acceptProposal(
      id,
      user.id,
      user.status,
      requestId,
    );
  }

  @Post(':id/decline')
  @HttpCode(HttpStatus.OK)
  @RequireCapabilities('proposal:respond')
  decline(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @RequestId() requestId: string,
  ) {
    return this.proposalsService.declineProposal(
      id,
      user.id,
      user.status,
      requestId,
    );
  }

  @Post(':id/counter')
  @RequireCapabilities('proposal:respond')
  counter(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(counterProposalSchema))
    body: CounterProposalInput,
    @RequestId() requestId: string,
  ) {
    return this.proposalsService.counterProposal(
      id,
      user.id,
      user.status,
      body,
      requestId,
    );
  }

  @Post(':id/withdraw')
  @HttpCode(HttpStatus.OK)
  withdraw(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @RequestId() requestId: string,
  ) {
    return this.proposalsService.withdrawProposal(id, user.id, requestId);
  }
}
