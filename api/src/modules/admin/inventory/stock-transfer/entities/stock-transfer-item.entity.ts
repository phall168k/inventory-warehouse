import { BaseEntity } from "@/database/entities/base.entity";
import { 
    Column, 
    Entity, 
    JoinColumn, 
    ManyToOne, 
    PrimaryGeneratedColumn 
} from "typeorm";
import { ProductEntity } from "@/modules/admin/master-data/product/entities/product.entity";
import { StockTransferEntity } from "./stock-transfer.entity";

@Entity({
    schema: 'admin',
    name: 'stock_transfer_items',
})
export class StockTransferItemEntity extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({
        name: 'stock_transfer_id',
        type: 'uuid',
        nullable: false,
    })
    stockTransferId: string;

    @ManyToOne(() => StockTransferEntity, (stockTransfer) => stockTransfer.items, {
        cascade: true,
    })
    @JoinColumn({
        name: 'stock_transfer_id'
    })
    stockTransfer: StockTransferEntity;

    @Column({
        name: 'product_id',
        type: 'uuid',
        nullable: false,
    })
    productId: string;

    @ManyToOne(() => ProductEntity, {
        cascade: true,
        nullable: true,
    })
    @JoinColumn({
        name: 'product_id',
    })
    product: ProductEntity;

    @Column({
        name: 'quantity',
        type: 'decimal',
        precision: 15,
        scale: 5,
        nullable: false,
    })
    quantity: number;

    @Column({
        name: 'note',
        type: 'varchar',
        length: '250',
        nullable: true,
    })
    note: string;

    constructor(partial?: Partial<StockTransferItemEntity>) {
        super();
        Object.assign(this, partial);
    }
}
