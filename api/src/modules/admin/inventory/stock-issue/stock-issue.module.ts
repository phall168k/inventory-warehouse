import { Module } from '@nestjs/common';
import { StockIssueService } from './stock-issue.service';
import { StockReceivingController } from './stock-issue.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StockIssueEntity } from './entities/stock-issue.entity';
import { StockIssueItemEntity } from './entities/stock-issue-item.entity';
import { StockMovementModule } from '../stock-movement/stock-movement.module';
import { StockModule } from '../stock/stock.module';
import { RedisModule } from '@/redis/redis.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      StockIssueEntity,
      StockIssueItemEntity,
    ]),
    StockMovementModule,
    StockModule,
    RedisModule,
  ],
  controllers: [StockReceivingController],
  providers: [StockIssueService],
})
export class StockIssueModule {}
