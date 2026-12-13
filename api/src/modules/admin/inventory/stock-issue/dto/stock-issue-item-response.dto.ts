import { ProductResponseDto } from "@/modules/admin/master-data/product/dto/product-response.dto";
import { ApiProperty } from "@nestjs/swagger";
import { StockIssueResponseDto } from "./stock-issue-response.dto";

export class StockIssueItemResponseDto {
    @ApiProperty()
    id: string;

    @ApiProperty()
    stockIssueId: string;

    @ApiProperty({
        type: () => StockIssueResponseDto,
    })
    stockIssue: StockIssueResponseDto;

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