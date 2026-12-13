import { WarehouseMapper } from "../../master-data/warehouse/warehouse.mapper";
import { UserMapper } from "../../system/user/user.mapper";
import { StockStatusEnum } from "../stock-receipt/entities/stock-receipt.entity";
import { CreateStockIssueRequestDto } from "./dto/create-stock-issue-request.dto";
import { StockIssueResponseDto } from "./dto/stock-issue-response.dto";
import { StockIssueSelectOptionResponseDto } from "./dto/stock-issue-select-option-response.dto";
import { UpdateStockIssueRequestDto } from "./dto/update-stock-issue-request.dto";
import { StockIssueItemEntity } from "./entities/stock-issue-item.entity";
import { StockIssueEntity } from "./entities/stock-issue.entity";
import { StockIssueItemMapper } from "./stock-issue-item.mapper";

export class StockIssueMapper {
    public static async toDto(entity: StockIssueEntity): Promise<StockIssueResponseDto> {
        const dto = new StockIssueResponseDto();

        dto.id = entity.id;
        dto.documentNumber = entity.documentNumber;
        dto.warehouseId = entity.warehouseId;
        dto.issueDate = entity.issueDate;
        dto.description = entity.description;
        dto.status = entity.status;
        dto.totalQuantity = entity.totalQuantity;
        dto.createdById = entity.createdById;
        dto.postedById = entity.postedById;
        dto.postedAt = entity.postedAt;
        dto.createdAt = entity.createdAt;
        dto.updatedAt = entity.updatedAt;
        dto.deletedAt = entity.deletedAt;
        dto.attachments = entity.attachments ? [...entity.attachments] : [];

        if (entity.warehouse) {
            dto.warehouse = await WarehouseMapper.toDto(entity.warehouse);
        }

        if (entity.createdBy) {
            dto.createdBy = await UserMapper.toDto(entity.createdBy);
        }

        if (entity.postedBy) {
            dto.postedBy = await UserMapper.toDto(entity.postedBy);
        }

        if (entity.items && entity.items.length > 0) {
            dto.items = await Promise.all(
                entity.items.map((item) => StockIssueItemMapper.toDto(item)),
            );
        } 

        return dto;
    }

    public static async toSelectOptionDto(entity: StockIssueEntity): Promise<StockIssueSelectOptionResponseDto> {
        const dto = new StockIssueSelectOptionResponseDto();

        dto.id = entity.id;
        dto.documentNumber = entity.documentNumber;
        dto.status = entity.status;

        return dto;
    }

    public static toCreateEntity(dto: CreateStockIssueRequestDto): StockIssueEntity {
        const entity = new StockIssueEntity();

        entity.documentNumber = dto.documentNumber;
        entity.warehouseId = dto.warehouseId;
        entity.issueDate = dto.issueDate;
        entity.description = dto.description;
        entity.status = StockStatusEnum.DRAFT;
        entity.totalQuantity = dto.totalQuantity;
        entity.attachments = dto.attachments ? [...dto.attachments] : [];
        entity.createdById = dto.createdById;
        if (dto.items && dto.items.length > 0) {
            entity.items = dto.items.map((itemDto) => {
                const itemEntity = StockIssueItemMapper.toCreateEntity(itemDto);
                return itemEntity;
            });
        }

        return entity;

    }

    public static toUpdateEntity(entity: StockIssueEntity, dto: UpdateStockIssueRequestDto): StockIssueEntity {
        entity.documentNumber = dto.documentNumber;
        entity.warehouseId = dto.warehouseId;
        entity.issueDate = dto.issueDate;
        entity.description = dto.description;
        entity.status = dto.status;
        entity.totalQuantity = dto.totalQuantity;
        entity.attachments = dto.attachments ? [...dto.attachments] : entity.attachments;

        if (dto.items && dto.items.length > 0) {
            entity.items = dto.items.map((itemDto) => {
                let itemEntity: StockIssueItemEntity | null = null;
                if (itemDto.id) {
                    itemEntity = StockIssueItemMapper.toUpdateEntity(
                        new StockIssueItemEntity({ id: itemDto.id }),
                        itemDto,
                    );
                } else {
                    itemEntity = StockIssueItemMapper.toCreateEntity(itemDto);
                }
                itemEntity.stockIssue = entity;
                return itemEntity;
            });
        }

        return entity;
    }
}