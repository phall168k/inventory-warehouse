import { ApiProperty } from "@nestjs/swagger";
import { StockStatusEnum } from "../../stock-receipt/entities/stock-receipt.entity";

export class StockAdjustmentSelectOptionResponseDto {
    @ApiProperty()
    id: string;

    @ApiProperty()
    documentNumber: string;

    @ApiProperty()
    status: StockStatusEnum;
}