import { BaseEntity } from "@/database/entities/base.entity";
import { 
    Column, 
    Entity, 
    JoinColumn, 
    ManyToOne, 
    PrimaryGeneratedColumn 
} from "typeorm";
import { ProductEntity } from "@/modules/admin/master-data/product/entities/product.entity";
import { StockIssueEntity } from "./stock-issue.entity";

@Entity({
    schema: 'admin',
    name: 'stock_issue_items',
})
export class StockIssueItemEntity extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({
        name: 'stock_issue_id',
        type: 'uuid',
        nullable: false,
    })
    stockIssueId: string;

    @ManyToOne(() => StockIssueEntity, (stockIssue) => stockIssue.items, {
        cascade: true,
    })
    @JoinColumn({
        name: 'stock_issue_id'
    })
    stockIssue: StockIssueEntity;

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

    constructor(partial?: Partial<StockIssueItemEntity>) {
        super();
        Object.assign(this, partial);
    }
}
