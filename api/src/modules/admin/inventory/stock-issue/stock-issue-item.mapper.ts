import { ProductMapper } from "../../master-data/product/product.mapper";
import { CreateStockIssueItemRequestDto } from "./dto/create-stock-issue-item-request.dto";
import { StockIssueItemResponseDto } from "./dto/stock-issue-item-response.dto";
import { UpdateStockIssueItemRequestDto } from "./dto/update-stock-issue-item-request.dto";
import { StockIssueItemEntity } from "./entities/stock-issue-item.entity";

export class StockIssueItemMapper {
    public static async toDto(entity: StockIssueItemEntity): Promise<StockIssueItemResponseDto> {
        const dto = new StockIssueItemResponseDto();

        dto.id = entity.id;
        dto.stockIssueId = entity.stockIssueId;
        dto.productId = entity.productId;
        dto.quantity = entity.quantity;
        dto.note = entity.note;
        dto.createdAt = entity.createdAt;
        dto.updatedAt = entity.updatedAt;
        dto.deletedAt = entity.deletedAt;

        if (entity.product) {
            dto.product = await ProductMapper.toDto(entity.product);
        }

        return dto;
    }

    public static toCreateEntity(dto: CreateStockIssueItemRequestDto): StockIssueItemEntity {
        const entity = new StockIssueItemEntity();

        entity.productId = dto.productId;
        entity.quantity = dto.quantity;
        entity.note = dto.note;

        return entity;
    }

    public static toUpdateEntity(entity: StockIssueItemEntity, dto: UpdateStockIssueItemRequestDto): StockIssueItemEntity {
        entity.productId = dto.productId;
        entity.quantity = dto.quantity;
        entity.note = dto.note;

        return entity;
    }
}