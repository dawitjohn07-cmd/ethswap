import { Module } from '@nestjs/common';
import { ExchangesController } from './exchanges.controller';
import { ExchangesPolicy } from './exchanges.policy';
import { ExchangesService } from './exchanges.service';

@Module({
  controllers: [ExchangesController],
  providers: [ExchangesPolicy, ExchangesService],
  exports: [ExchangesService, ExchangesPolicy],
})
export class ExchangesModule {}
