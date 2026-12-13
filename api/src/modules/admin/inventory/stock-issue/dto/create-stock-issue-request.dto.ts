import { ApiHideProperty, ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { ArrayMinSize, ArrayUnique, IsArray, IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { AttachmentDto } from "@/common/dto/attachment.dto";
import { CreateStockIssueItemRequestDto } from "./create-stock-issue-item-request.dto";
import { Type } from "class-transformer";
import { StockStatusEnum } from "../../stock-receipt/entities/stock-receipt.entity";

export class CreateStockIssueRequestDto {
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
    issueDate: Date;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty()
    @IsNotEmpty()
    @IsEnum(StockStatusEnum)
    status: StockStatusEnum;

    @ApiProperty()
    @IsNotEmpty()
    totalQuantity: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsArray()
    attachments?: AttachmentDto[];
    
    @ApiHideProperty()
    createdById: string;

    @ApiProperty({
        type: () => [CreateStockIssueItemRequestDto]
    })
    @IsArray()
    @ArrayMinSize(1)
    @ArrayUnique((item: CreateStockIssueItemRequestDto) => item?.productId, { 
        message: 'Each product may only appear once in a issue' 
    })
    @Type(() => CreateStockIssueItemRequestDto)
    @ValidateNested({ 
        each: true 
    })
    items: CreateStockIssueItemRequestDto[];

}
