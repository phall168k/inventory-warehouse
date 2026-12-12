import 'reflect-metadata';
import assert from 'node:assert/strict';
import { BadRequestException } from '@nestjs/common';
import { StockTransferService } from '../src/modules/admin/inventory/stock-transfer/stock-transfer.service';
import { StockStatusEnum } from '../src/modules/admin/inventory/stock-receipt/entities/stock-receipt.entity';

async function main() {
  let saved = false;
  const repository = {
    findOne: async () => ({ fromWarehouseId: 'a', toWarehouseId: 'b', status: StockStatusEnum.DRAFT, items: [] as { id: string }[] }),
    save: async (entity: unknown) => { saved = true; return entity; },
  };
  const service = new StockTransferService(repository as never, {} as never, { del: async () => {} } as never, {} as never, {} as never);
  await assert.rejects(service.create({ fromWarehouseId: 'A', toWarehouseId: 'a' } as never), BadRequestException);
  await assert.rejects(service.update('id', { fromWarehouseId: 'b' }), BadRequestException);
  await assert.rejects(service.update('id', { toWarehouseId: 'a' }), BadRequestException);
  assert.equal(saved, false);
  console.log('Stock transfer warehouse validation passed');
}
void main();
