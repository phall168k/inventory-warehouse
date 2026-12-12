import { Module } from '@nestjs/common';
import { StockModule } from './stock/stock.module';
import { StockMovementModule } from './stock-movement/stock-movement.module';
import { StockReceiptModule } from './stock-receipt/stock-receipt.module';
import { StockAdjustmentModule } from './stock-adjustment/stock-adjustment.module';
import { StockTransferModule } from './stock-transfer/stock-transfer.module';

@Module({
  imports: [
    StockModule, 
    StockMovementModule, 
    StockReceiptModule, StockAdjustmentModule, StockTransferModule,
  ],
})
export class InventoryModule {}
