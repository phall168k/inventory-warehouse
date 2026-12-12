import { 
  BadRequestException, 
  Injectable, 
  NotFoundException 
} from '@nestjs/common';
import { CreateStockTransferRequestDto } from './dto/create-stock-transfer-request.dto';
import { UpdateStockTransferRequestDto } from './dto/update-stock-transfer-request.dto';
import { BasePaginationService } from '@/common/services/base-pagination.service';
import { StockTransferEntity } from './entities/stock-transfer.entity';
import { StockTransferItemEntity } from './entities/stock-transfer-item.entity';
import { StockTransferResponseDto } from './dto/stock-transfer-response.dto';
import { 
  Not, 
  Repository 
} from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { StockTransferMapper } from './stock-transfer.mapper';
import { handleError } from '@/common/utils/handle-error.util';
import { StockTransferSelectOptionResponseDto } from './dto/stock-transfer-select-option-response.dto';
import { RedisService } from '@/redis/redis.service';
import { RedisCacheKeys } from '@/redis/constants/redis-cache-keys.constants';
import { StockPostingRequestDto } from '../stock/dto/stock-posting-request.dto';
import { StockStatusEnum } from '../stock-receipt/entities/stock-receipt.entity';
import { StockService } from '../stock/stock.service';
import { StockMovementTypeEnum } from '../stock-movement/entities/stock-movement.entity';
import { StockMovementService } from '../stock-movement/stock-movement.service';

@Injectable()
export class StockTransferService extends BasePaginationService<StockTransferEntity, StockTransferResponseDto>{
  protected SEARCHABLE_COLUMNS = [
    'documentNumber', 
    'createdBy.nameEn', 
    'createdBy.nameKh', 
    'fromWarehouse.code', 
    'fromWarehouse.nameEn', 
    'fromWarehouse.nameKh',
    'toWarehouse.code', 
    'toWarehouse.nameEn', 
    'toWarehouse.nameKh',
    'postedBy.nameEn', 
    'postedBy.nameKh', 
    'description',
    'status',
  ];
  protected RELATIONSHIP_FIELDS = [
    'createdBy', 
    'postedBy', 
    'fromWarehouse',
    'toWarehouse',
  ];

  constructor(
    @InjectRepository(StockTransferEntity)
    private readonly stockTransferRepository: Repository<StockTransferEntity>,
    @InjectRepository(StockTransferItemEntity)
    private readonly stockTransferItemRepository: Repository<StockTransferItemEntity>,
    private readonly redisService: RedisService,
    private readonly stockService: StockService,
    private readonly stockMovementService: StockMovementService,
  ) {
    super();
  }

  protected get repository(): Repository<StockTransferEntity> {
    return this.stockTransferRepository;
  }

  protected getMapperResponseEntityField(
    entity: StockTransferEntity,
  ): Promise<StockTransferResponseDto> {
    return StockTransferMapper.toDto(entity);
  }

  private assertDistinctWarehouses(fromWarehouseId: string, toWarehouseId: string): void {
    if (fromWarehouseId?.toLowerCase() === toWarehouseId?.toLowerCase()) {
      throw new BadRequestException('Source and destination warehouses must be different');
    }
  }

  public async create(dto: CreateStockTransferRequestDto): Promise<StockTransferResponseDto> {
    try {
      this.assertDistinctWarehouses(dto.fromWarehouseId, dto.toWarehouseId);
      let entity = StockTransferMapper.toCreateEntity(dto);
      entity = await this.stockTransferRepository.save(entity);
      return StockTransferMapper.toDto(entity);
    } catch (error) {
      handleError(error);
    }
  }

  public async findAllForSelectOption(): Promise<StockTransferSelectOptionResponseDto[]> {
    try {
      const cacheKey = RedisCacheKeys.STOCK_TRANSFER.SELECT;
      const cachedStockTransfers = await this.redisService.get<StockTransferSelectOptionResponseDto[]>(cacheKey);

      if (cachedStockTransfers !== null) return cachedStockTransfers;

      const entities = await this.stockTransferRepository.find();
      const mappedItems = await Promise.all(
        entities.map((item) => StockTransferMapper.toSelectOptionDto(item)),
      );
      await this.redisService.set<StockTransferSelectOptionResponseDto[]>(cacheKey, mappedItems);
      return mappedItems;
    } catch (error) {
      handleError(error);
    }
  }

  public async findOne(id: string): Promise<StockTransferResponseDto> {
    try {
      const cacheKey = RedisCacheKeys.STOCK_TRANSFER.DETAIL(id);
      const cachedStockTransfer = await this.redisService.get<StockTransferResponseDto>(cacheKey);
      if (cachedStockTransfer) return cachedStockTransfer;
      const entity = await this.stockTransferRepository.findOne({
        where: { id },
        relations:  {
          fromWarehouse: true,
          toWarehouse: true,
          createdBy: true,
          postedBy: true,
          items: {
            product: true,
          },
        },
      });
      if (!entity) throw new NotFoundException('Stock transfer not found');
      const mappedStockTransfer = await StockTransferMapper.toDto(entity);
      await this.redisService.set<StockTransferResponseDto>(cacheKey, mappedStockTransfer);
      return mappedStockTransfer;
    } catch (error) {
      handleError(error);
    }
  }

  public async update(id: string, dto: UpdateStockTransferRequestDto): Promise<StockTransferResponseDto> {
    try {
      let entity = await this.stockTransferRepository.findOne({
        where: { id },
        relations: {
          items: true,
        },
      });
      if (!entity) throw new NotFoundException('Stock transfer not found');
      if (entity.status !== StockStatusEnum.DRAFT) throw new BadRequestException('Only draft transfer can be updated');
      this.assertDistinctWarehouses(dto.fromWarehouseId ?? entity.fromWarehouseId, dto.toWarehouseId ?? entity.toWarehouseId);
      const existingItemIds = entity.items.map((item) => item.id);
      const dtoItemIds = dto.items?.map((item) => item.id) ?? [];
      const itemsToRemove = dto.items ? existingItemIds.filter(
        (itemId) => !dtoItemIds.includes(itemId),
      ) : [];
      if (itemsToRemove.length > 0) {
        await this.stockTransferItemRepository.softDelete(itemsToRemove);
      }
      entity = StockTransferMapper.toUpdateEntity(entity, dto);
      entity = await this.stockTransferRepository.save(entity);
      await this.redisService.del(RedisCacheKeys.STOCK_TRANSFER.DETAIL(id), RedisCacheKeys.STOCK_TRANSFER.SELECT);
      return StockTransferMapper.toDto(entity);
    } catch (error) { 
      handleError(error);
    }
  }

  public async remove(id: string): Promise<void> {
    try {
      const entity = await this.stockTransferRepository.findOneBy({ id });
      if (!entity) throw new NotFoundException('Stock transfer not found');
      if (entity.status !== StockStatusEnum.DRAFT) throw new BadRequestException('Only draft transfer can be deleted');
      await this.stockTransferRepository.softDelete(id);
      await this.redisService.del(RedisCacheKeys.STOCK_TRANSFER.DETAIL(id));
    } catch (error) {
      handleError(error);
    }
  }

  public async posting(dto: StockPostingRequestDto): Promise<void> {
    try {
      const entity = await this.stockTransferRepository.findOne({ 
        where: { 
          id: dto.id,
          status: Not(StockStatusEnum.CANCELLED),
        },
        relations: {
          items: true,
        },
      });
      if (!entity) throw new NotFoundException('Stock transfer not found');
      if (entity.status !== StockStatusEnum.DRAFT) throw new BadRequestException('Only draft transfer can be posted or cancelled');
      if (![StockStatusEnum.POSTED, StockStatusEnum.CANCELLED].includes(dto.status)) throw new BadRequestException('Invalid transfer status');
      await this.stockService.updateStockPostingStatus(
        this.stockTransferRepository, 
        dto.id, 
        dto.status, 
        dto.postedById, 
        'transferQuantity',
        'toWarehouseId'
      );
      if (dto.status !== 'CANCELLED') {
        const stockMovements = entity.items.flatMap((item) => [
          {
            productId: item.productId,
            warehouseId: entity.fromWarehouseId,
            movementType: StockMovementTypeEnum.TRANSFER_OUT,
            referenceType: 'Stock transfer',
            referenceId: entity.id,
            quantityChange: -item.quantity,
            createdById: dto.postedById,
          },
          {
            productId: item.productId,
            warehouseId: entity.toWarehouseId,
            movementType: StockMovementTypeEnum.TRANSFER_IN,
            referenceType: 'Stock transfer',
            referenceId: entity.id,
            quantityChange: item.quantity,
            createdById: dto.postedById,
          },
        ]);
        await this.stockMovementService.create(stockMovements);
      }
      await this.redisService.del(RedisCacheKeys.STOCK_ADJUSTMENT.DETAIL(dto.id));
    } catch (error) {
      handleError(error);
    }
  }
}
