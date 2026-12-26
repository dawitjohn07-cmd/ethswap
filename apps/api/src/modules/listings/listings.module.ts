import { Module } from '@nestjs/common';
import { ListingsController } from './listings.controller';
import { ListingsPolicy } from './listings.policy';
import { ListingsService } from './listings.service';

@Module({
  controllers: [ListingsController],
  providers: [ListingsPolicy, ListingsService],
  exports: [ListingsService, ListingsPolicy],
})
export class ListingsModule {}
