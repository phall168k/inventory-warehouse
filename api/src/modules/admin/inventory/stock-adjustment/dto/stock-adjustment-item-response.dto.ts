import { ApiProperty } from "@nestjs/swagger";
import { StockAdjustmentResponseDto } from "./stock-adjustment-response.dto";
import { ProductResponseDto } from "@/modules/admin/master-data/product/dto/product-response.dto";

export class StockAdjustmentItemResponseDto {
    @ApiProperty()
    id: string;

    @ApiProperty()
    stockAdjustmentId: string;

    @ApiProperty({
        type: () => StockAdjustmentResponseDto,
    })
    stockAdjustment: StockAdjustmentResponseDto;

    @ApiProperty()
    productId: string;

    @ApiProperty()
    product: ProductResponseDto;

    @ApiProperty()
    quantity: number;

    @ApiProperty()
    note: string;

    @ApiProperty()
    createdAt: Date;

    @ApiProperty()
    updatedAt: Date;

    @ApiProperty()
    deletedAt: Date;
}