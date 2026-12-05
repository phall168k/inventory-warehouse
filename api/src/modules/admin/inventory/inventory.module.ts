import { Module } from '@nestjs/common';
import { StockModule } from './stock/stock.module';
import { StockMovementModule } from './stock-movement/stock-movement.module';
import { StockReceiptModule } from './stock-receipt/stock-receipt.module';
import { StockAdjustmentModule } from './stock-adjustment/stock-adjustment.module';

@Module({
  imports: [
    StockModule, 
    StockMovementModule, 
    StockReceiptModule, StockAdjustmentModule,
  ],
})
export class InventoryModule {}
