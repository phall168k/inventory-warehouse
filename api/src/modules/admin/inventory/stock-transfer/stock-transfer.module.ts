import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RedisModule } from '@/redis/redis.module';
import { StockModule } from '../stock/stock.module';
import { StockMovementModule } from '../stock-movement/stock-movement.module';
import { StockTransferService } from './stock-transfer.service';
import { StockTransferController } from './stock-transfer.controller';
import { StockTransferItemEntity } from './entities/stock-transfer-item.entity';
import { StockTransferEntity } from './entities/stock-transfer.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      StockTransferEntity,
      StockTransferItemEntity,
    ]),
    RedisModule,
    StockModule,
    StockMovementModule,
  ],
  controllers: [StockTransferController],
  providers: [StockTransferService],
})
export class StockTransferModule {}
