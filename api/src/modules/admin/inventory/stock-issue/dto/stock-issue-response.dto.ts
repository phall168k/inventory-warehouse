import { WarehouseResponseDto } from "@/modules/admin/master-data/warehouse/dto/warehouse-response.dto";
import { ApiProperty } from "@nestjs/swagger";
import { UserResponseDto } from "@/modules/admin/system/user/dto/user-response.dto";
import { AttachmentDto } from "@/common/dto/attachment.dto";
import { StockIssueItemResponseDto } from "./stock-issue-item-response.dto";
import { StockStatusEnum } from "../../stock-receipt/entities/stock-receipt.entity";

export class StockIssueResponseDto {
    @ApiProperty()
    id: string;

    @ApiProperty()
    documentNumber: string;

    @ApiProperty()
    warehouseId: string;

    @ApiProperty()
    warehouse: WarehouseResponseDto;

    @ApiProperty()
    issueDate: Date;
    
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
        type: () => [StockIssueItemResponseDto]
    })
    items: StockIssueItemResponseDto[];
}