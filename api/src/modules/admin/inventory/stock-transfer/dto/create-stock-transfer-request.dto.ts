import { 
    ApiHideProperty, 
    ApiProperty, 
    ApiPropertyOptional 
} from "@nestjs/swagger";
import { 
    ArrayMinSize, 
    ArrayUnique, 
    IsArray, 
    IsDateString, 
    IsEnum, 
    IsNotEmpty, 
    IsOptional, 
    IsString, 
    IsUUID, 
    ValidateNested 
} from "class-validator";
import { StockStatusEnum } from "../../stock-receipt/entities/stock-receipt.entity";
import { AttachmentDto } from "@/common/dto/attachment.dto";
import { Type } from "class-transformer";
import { CreateStockTransferItemRequestDto } from "./create-stock-transfer-item-request.dto";

export class CreateStockTransferRequestDto {
    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    documentNumber: string;

    @ApiProperty()
    @IsNotEmpty()
    @IsUUID()
    fromWarehouseId: string;

    @ApiProperty()
    @IsNotEmpty()
    @IsUUID()
    toWarehouseId: string;

    @ApiProperty()
    @IsNotEmpty()
    @IsDateString()
    transferDate: Date;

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
        type: () => [CreateStockTransferItemRequestDto]
    })
    @IsArray()
    @ArrayMinSize(1)
    @ArrayUnique((item: CreateStockTransferItemRequestDto) => item?.productId, { 
        message: 'Each product may only appear once in a transfer' 
    })
    @Type(() => CreateStockTransferItemRequestDto)
    @ValidateNested({ 
        each: true 
    })
    items: CreateStockTransferItemRequestDto[];
}
