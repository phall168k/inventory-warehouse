import { ApiHideProperty, ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { ArrayMinSize, ArrayUnique, IsArray, IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { StockStatusEnum } from "../../stock-receipt/entities/stock-receipt.entity";
import { AttachmentDto } from "@/common/dto/attachment.dto";
import { Type } from "class-transformer";
import { CreateStockAdjustmentItemRequestDto } from "./create-stock-adjustment-item-request.dto";

export class CreateStockAdjustmentRequestDto {
    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    documentNumber: string;

    @ApiProperty()
    @IsNotEmpty()
    @IsUUID()
    warehouseId: string;

    @ApiProperty()
    @IsNotEmpty()
    @IsDateString()
    adjustmentDate: Date;

    @ApiPropertyOptional()
    @IsOptional()
    description?: string;

    @ApiProperty()
    @IsNotEmpty()
    @IsEnum(StockStatusEnum)
    status: StockStatusEnum;

    @ApiProperty()
    @IsNotEmpty()
    totalQuantity: number;

    @ApiHideProperty()
    createdById: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsArray()
    attachments?: AttachmentDto[];

    @ApiProperty({
        type: () => [CreateStockAdjustmentItemRequestDto]
    })
    @IsArray()
    @ArrayMinSize(1)
    @ArrayUnique((item: CreateStockAdjustmentItemRequestDto) => item?.productId, { 
        message: 'Each product may only appear once in a receipt' 
    })
    @Type(() => CreateStockAdjustmentItemRequestDto)
    @ValidateNested({ 
        each: true 
    })
    items: CreateStockAdjustmentItemRequestDto[];
}
