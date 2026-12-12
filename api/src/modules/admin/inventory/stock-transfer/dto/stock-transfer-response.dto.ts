import { WarehouseResponseDto } from "@/modules/admin/master-data/warehouse/dto/warehouse-response.dto";
import { ApiProperty } from "@nestjs/swagger";
import { StockStatusEnum } from "../../stock-receipt/entities/stock-receipt.entity";
import { UserResponseDto } from "@/modules/admin/system/user/dto/user-response.dto";
import { AttachmentDto } from "@/common/dto/attachment.dto";
import { StockTransferItemResponseDto } from "./stock-transfer-item-response.dto";

export class StockTransferResponseDto {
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
    transferDate: Date;

    @ApiProperty()
    description: string;

    @ApiProperty()
    status: StockStatusEnum;

    @ApiProperty()
    totalQuantity: number;

    @ApiProperty()
    createdById: string;

    @ApiProperty()
    createdBy: UserResponseDto;

    @ApiProperty()
    postedById: string;

    @ApiProperty()
    postedBy: UserResponseDto;

    @ApiProperty()
    postedAt: Date;

    @ApiProperty()
    attachments: AttachmentDto[];

    @ApiProperty()
    createdAt: Date;

    @ApiProperty()
    updatedAt: Date;

    @ApiProperty()
    deletedAt: Date;

    @ApiProperty({
        type: () => [StockTransferItemResponseDto]
    })
    items: StockTransferItemResponseDto[];
}