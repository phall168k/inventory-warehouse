import { Module } from '@nestjs/common';
import { StockAdjustmentService } from './stock-adjustment.service';
import { StockAdjustmentController } from './stock-adjustment.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StockAdjustmentEntity } from './entities/stock-adjustment.entity';
import { StockAdjustmentItemEntity } from './entities/stock-adjustment-item.entity';
import { RedisModule } from '@/redis/redis.module';
import { StockModule } from '../stock/stock.module';
import { StockMovementModule } from '../stock-movement/stock-movement.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      StockAdjustmentEntity,
      StockAdjustmentItemEntity,
    ]),
    RedisModule,
    StockModule,
    StockMovementModule,
  ],
  controllers: [StockAdjustmentController],
  providers: [StockAdjustmentService],
})
export class StockAdjustmentModule {}
