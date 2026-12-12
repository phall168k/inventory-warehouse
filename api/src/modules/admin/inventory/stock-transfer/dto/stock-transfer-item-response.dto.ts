import { ApiProperty } from "@nestjs/swagger";
import { ProductResponseDto } from "@/modules/admin/master-data/product/dto/product-response.dto";
import { StockTransferResponseDto } from "./stock-transfer-response.dto";

export class StockTransferItemResponseDto {
    @ApiProperty()
    id: string;

    @ApiProperty()
    stockTransferId: string;

    @ApiProperty({
        type: () => StockTransferResponseDto,
    })
    stockTransfer: StockTransferResponseDto;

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