import { BaseEntity } from "@/database/entities/base.entity";
import { 
    Column, 
    Entity, 
    JoinColumn, 
    ManyToOne, 
    PrimaryGeneratedColumn 
} from "typeorm";
import { StockAdjustmentEntity } from "./stock-adjustment.entity";
import { ProductEntity } from "@/modules/admin/master-data/product/entities/product.entity";

@Entity({
    schema: 'admin',
    name: 'stock_adjustment_items',
})
export class StockAdjustmentItemEntity extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({
        name: 'stock_adjustment_id',
        type: 'uuid',
        nullable: false,
    })
    stockAdjustmentId: string;

    @ManyToOne(() => StockAdjustmentEntity, (stockAdjustment) => stockAdjustment.items, {
        cascade: true,
    })
    @JoinColumn({
        name: 'stock_adjustment_id'
    })
    stockAdjustment: StockAdjustmentEntity;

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

    constructor(partial?: Partial<StockAdjustmentItemEntity>) {
        super();
        Object.assign(this, partial);
    }
}
