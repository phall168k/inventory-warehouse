import { WarehouseMapper } from "../../master-data/warehouse/warehouse.mapper";
import { UserMapper } from "../../system/user/user.mapper";
import { StockStatusEnum } from "../stock-receipt/entities/stock-receipt.entity";
import { CreateStockTransferRequestDto } from "./dto/create-stock-transfer-request.dto";
import { StockTransferResponseDto } from "./dto/stock-transfer-response.dto";
import { StockTransferSelectOptionResponseDto } from "./dto/stock-transfer-select-option-response.dto";
import { UpdateStockTransferRequestDto } from "./dto/update-stock-transfer-request.dto";
import { StockTransferItemEntity } from "./entities/stock-transfer-item.entity";
import { StockTransferEntity } from "./entities/stock-transfer.entity";
import { StockTransferItemMapper } from "./stock-transfer-item.mapper";

export class StockTransferMapper {
    public static async toDto(entity: StockTransferEntity): Promise<StockTransferResponseDto> {
        const dto = new StockTransferResponseDto();

        dto.id = entity.id;
        dto.documentNumber = entity.documentNumber;
        dto.fromWarehouseId = entity.fromWarehouseId;
        dto.toWarehouseId = entity.toWarehouseId;
        dto.transferDate = entity.transferDate;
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

        if (entity.fromWarehouse) {
            dto.fromWarehouse = await WarehouseMapper.toDto(entity.fromWarehouse);
        }

        if (entity.toWarehouse) {
            dto.toWarehouse = await WarehouseMapper.toDto(entity.toWarehouse);
        }

        if (entity.createdBy) {
            dto.createdBy = await UserMapper.toDto(entity.createdBy);
        }

        if (entity.postedBy) {
            dto.postedBy = await UserMapper.toDto(entity.postedBy);
        }

        if (entity.items && entity.items.length > 0) {
            dto.items = await Promise.all(
                entity.items.map((item) => StockTransferItemMapper.toDto(item)),
            );
        } 

        return dto;
    }

    public static async toSelectOptionDto(entity: StockTransferEntity): Promise<StockTransferSelectOptionResponseDto> {
        const dto = new StockTransferSelectOptionResponseDto();

        dto.id = entity.id;
        dto.documentNumber = entity.documentNumber;
        dto.fromWarehouseId = entity.fromWarehouseId;
        dto.toWarehouseId = entity.toWarehouseId;
        dto.status = entity.status;

        if (entity.fromWarehouse) {
            dto.fromWarehouse = await WarehouseMapper.toDto(entity.fromWarehouse);
        }

        if (entity.toWarehouse) {
            dto.toWarehouse = await WarehouseMapper.toDto(entity.toWarehouse);
        }

        return dto;
    }

    public static toCreateEntity(dto: CreateStockTransferRequestDto): StockTransferEntity {
        const entity = new StockTransferEntity();

        entity.documentNumber = dto.documentNumber;
        entity.fromWarehouseId = dto.fromWarehouseId;
        entity.toWarehouseId = dto.toWarehouseId;
        entity.transferDate = dto.transferDate;
        entity.description = dto.description;
        entity.status = StockStatusEnum.DRAFT;
        entity.totalQuantity = dto.totalQuantity;
        entity.attachments = dto.attachments ? [...dto.attachments] : [];
        entity.createdById = dto.createdById;
        if (dto.items && dto.items.length > 0) {
            entity.items = dto.items.map((itemDto) => {
                const itemEntity = StockTransferItemMapper.toCreateEntity(itemDto);
                return itemEntity;
            });
        }

        return entity;
    }

    public static toUpdateEntity(entity: StockTransferEntity, dto: UpdateStockTransferRequestDto): StockTransferEntity {
        entity.documentNumber = dto.documentNumber;
        entity.fromWarehouseId = dto.fromWarehouseId;
        entity.toWarehouseId = dto.toWarehouseId;
        entity.transferDate = dto.transferDate;
        entity.description = dto.description;
        // Status changes must go through the posting endpoint.
        entity.totalQuantity = dto.totalQuantity;
        entity.attachments = dto.attachments ? [...dto.attachments] : entity.attachments;

        if (dto.items && dto.items.length > 0) {
            entity.items = dto.items.map((itemDto) => {
                let itemEntity: StockTransferItemEntity | null = null;
                if (itemDto.id) {
                    itemEntity = StockTransferItemMapper.toUpdateEntity(
                        new StockTransferItemEntity({ id: itemDto.id }),
                        itemDto,
                    );
                } else {
                    itemEntity = StockTransferItemMapper.toCreateEntity(itemDto);
                }
                itemEntity.stockTransfer = entity;
                return itemEntity;
            });
        }

        return entity;
    }
}