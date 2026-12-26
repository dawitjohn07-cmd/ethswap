import { Module } from '@nestjs/common';
import { ProposalsController } from './proposals.controller';
import { ProposalsPolicy } from './proposals.policy';
import { ProposalsService } from './proposals.service';

@Module({
  controllers: [ProposalsController],
  providers: [ProposalsPolicy, ProposalsService],
  exports: [ProposalsService, ProposalsPolicy],
})
export class ProposalsModule {}
