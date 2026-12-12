import { ApiProperty } from "@nestjs/swagger";
import { StockStatusEnum } from "../../stock-receipt/entities/stock-receipt.entity";
import { WarehouseResponseDto } from "@/modules/admin/master-data/warehouse/dto/warehouse-response.dto";

export class StockTransferSelectOptionResponseDto {
    @ApiProperty()
    id: string;

    @ApiProperty()
    documentNumber: string;

    @ApiProperty()
    fromWarehouseId: string;

    @ApiProperty()
    fromWarehouse: WarehouseResponseDto;

    @ApiProperty()
    toWarehouseId: string;

    @ApiProperty()
    toWarehouse: WarehouseResponseDto;

    @ApiProperty()
    status: StockStatusEnum;
}