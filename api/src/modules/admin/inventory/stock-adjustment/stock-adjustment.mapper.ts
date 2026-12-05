import { WarehouseMapper } from "../../master-data/warehouse/warehouse.mapper";
import { UserMapper } from "../../system/user/user.mapper";
import { StockStatusEnum } from "../stock-receipt/entities/stock-receipt.entity";
import { CreateStockAdjustmentRequestDto } from "./dto/create-stock-adjustment-request.dto";
import { StockAdjustmentResponseDto } from "./dto/stock-adjustment-response.dto";
import { StockAdjustmentSelectOptionResponseDto } from "./dto/stock-adjustment-select-option-response.dto";
import { UpdateStockAdjustmentRequestDto } from "./dto/update-stock-adjustment.dto";
import { StockAdjustmentItemEntity } from "./entities/stock-adjustment-item.entity";
import { StockAdjustmentEntity } from "./entities/stock-adjustment.entity";
import { StockAdjustmentItemMapper } from "./stock-adjustment-item.mapper";

export class StockAdjustmentMapper {
    public static async toDto(entity: StockAdjustmentEntity): Promise<StockAdjustmentResponseDto> {
        const dto = new StockAdjustmentResponseDto();

        dto.id = entity.id;
        dto.documentNumber = entity.documentNumber;
        dto.warehouseId = entity.warehouseId;
        dto.adjustmentDate = entity.adjustmentDate;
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
                entity.items.map((item) => StockAdjustmentItemMapper.toDto(item)),
            );
        } 

        return dto;
    }

    public static async toSelectOptionDto(entity: StockAdjustmentEntity): Promise<StockAdjustmentSelectOptionResponseDto> {
        const dto = new StockAdjustmentSelectOptionResponseDto();

        dto.id = entity.id;
        dto.documentNumber = entity.documentNumber;
        dto.status = entity.status;

        return dto;
    }

    public static toCreateEntity(dto: CreateStockAdjustmentRequestDto): StockAdjustmentEntity {
        const entity = new StockAdjustmentEntity();

        entity.documentNumber = dto.documentNumber;
        entity.warehouseId = dto.warehouseId;
        entity.adjustmentDate = dto.adjustmentDate;
        entity.description = dto.description;
        entity.status = StockStatusEnum.DRAFT;
        entity.totalQuantity = dto.totalQuantity;
        entity.attachments = dto.attachments ? [...dto.attachments] : [];
        entity.createdById = dto.createdById;
        if (dto.items && dto.items.length > 0) {
            entity.items = dto.items.map((itemDto) => {
                const itemEntity = StockAdjustmentItemMapper.toCreateEntity(itemDto);
                return itemEntity;
            });
        }

        return entity;
    }

    public static toUpdateEntity(entity: StockAdjustmentEntity, dto: UpdateStockAdjustmentRequestDto): StockAdjustmentEntity {
        entity.documentNumber = dto.documentNumber;
        entity.warehouseId = dto.warehouseId;
        entity.adjustmentDate = dto.adjustmentDate;
        entity.description = dto.description;
        // Status changes must go through the posting endpoint.
        entity.totalQuantity = dto.totalQuantity;
        entity.attachments = dto.attachments ? [...dto.attachments] : entity.attachments;

        if (dto.items && dto.items.length > 0) {
            entity.items = dto.items.map((itemDto) => {
                let itemEntity: StockAdjustmentItemEntity | null = null;
                if (itemDto.id) {
                    itemEntity = StockAdjustmentItemMapper.toUpdateEntity(
                        new StockAdjustmentItemEntity({ id: itemDto.id }),
                        itemDto,
                    );
                } else {
                    itemEntity = StockAdjustmentItemMapper.toCreateEntity(itemDto);
                }
                itemEntity.stockAdjustment = entity;
                return itemEntity;
            });
        }

        return entity;
    }
}