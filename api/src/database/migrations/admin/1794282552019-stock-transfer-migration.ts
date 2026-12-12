import { 
  MigrationInterface, 
  QueryRunner, 
  Table 
} from 'typeorm';
import { commonFields } from '../common.fields';

export class StockTransferMigration1794282552019 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(new Table({
      name: 'admin.stock_transfers',
      columns: [
        { 
          name: 'id', 
          type: 'uuid', 
          isPrimary: true, 
          isGenerated: true, 
          generationStrategy: 'uuid' 
        },
        { 
          name: 'document_number', 
          type: 'varchar', 
          length: '150',
          isUnique: true, 
        },
        { 
          name: 'from_warehouse_id', 
          type: 'uuid' 
        },
        { 
          name: 'to_warehouse_id', 
          type: 'uuid' 
        },
        { 
          name: 'transfer_date', 
          type: 'date' 
        },
        { 
          name: 'description', 
          type: 'varchar', 
          length: '250', 
          isNullable: true 
        },
        { 
          name: 'status', 
          type: 'enum', 
          enum: [
            'DRAFT', 
            'POSTED', 
            'CANCELLED'
          ], 
          enumName: 'stock_transfers_status_enum' 
        },
        { 
          name: 'total_quantity', 
          type: 'decimal', 
          precision: 15, 
          scale: 5 
        },
        { 
          name: 'created_by_id', 
          type: 'uuid' 
        },
        { 
          name: 'posted_by_id', 
          type: 'uuid', 
          isNullable: true 
        },
        { 
          name: 'posted_at', 
          type: 'timestamptz', 
          isNullable: true 
        },
        { 
          name: 'attachments', 
          type: 'jsonb', 
          isNullable: true 
        },
        ...commonFields,
      ],
      checks: [
        {
          name: 'CHK_stock_transfers_distinct_warehouses',
          expression: '"from_warehouse_id" <> "to_warehouse_id"',
        },
      ],
      uniques: [
        { 
          name: 'UQ_stock_transfers_document_number', 
          columnNames: ['document_number'] 
        }
      ],
      foreignKeys: [
        { 
          name: 'FK_stock_transfers_from_warehouse', 
          columnNames: ['from_warehouse_id'], 
          referencedTableName: 'admin.warehouses', 
          referencedColumnNames: ['id'], 
          onDelete: 'RESTRICT', 
          onUpdate: 'CASCADE' 
        },
        { 
          name: 'FK_stock_transfers_to_warehouse', 
          columnNames: ['to_warehouse_id'], 
          referencedTableName: 'admin.warehouses', 
          referencedColumnNames: ['id'], 
          onDelete: 'RESTRICT', 
          onUpdate: 'CASCADE' 
        },
        { 
          name: 'FK_stock_transfers_created_by', 
          columnNames: ['created_by_id'], 
          referencedTableName: 'admin.users', 
          referencedColumnNames: ['id'], 
          onDelete: 'RESTRICT', 
          onUpdate: 'CASCADE' 
        },
        { 
          name: 'FK_stock_transfers_posted_by', 
          columnNames: ['posted_by_id'], 
          referencedTableName: 'admin.users', 
          referencedColumnNames: ['id'], 
          onDelete: 'SET NULL', 
          onUpdate: 'CASCADE' 
        },
      ],
    }), true);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('admin.stock_transfers', true);
  }
}
