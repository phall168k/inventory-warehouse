import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateStockAdjustmentRequestDto } from './dto/create-stock-adjustment-request.dto';
import { UpdateStockAdjustmentRequestDto } from './dto/update-stock-adjustment.dto';
import { BasePaginationService } from '@/common/services/base-pagination.service';
import { StockAdjustmentEntity } from './entities/stock-adjustment.entity';
import { StockAdjustmentItemEntity } from './entities/stock-adjustment-item.entity';
import { StockAdjustmentResponseDto } from './dto/stock-adjustment-response.dto';
import { Not, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { StockAdjustmentMapper } from './stock-adjustment.mapper';
import { handleError } from '@/common/utils/handle-error.util';
import { StockAdjustmentSelectOptionResponseDto } from './dto/stock-adjustment-select-option-response.dto';
import { RedisService } from '@/redis/redis.service';
import { RedisCacheKeys } from '@/redis/constants/redis-cache-keys.constants';
import { StockPostingRequestDto } from '../stock/dto/stock-posting-request.dto';
import { StockStatusEnum } from '../stock-receipt/entities/stock-receipt.entity';
import { StockService } from '../stock/stock.service';
import { StockMovementTypeEnum } from '../stock-movement/entities/stock-movement.entity';
import { StockMovementService } from '../stock-movement/stock-movement.service';

@Injectable()
export class StockAdjustmentService extends BasePaginationService<StockAdjustmentEntity, StockAdjustmentResponseDto>{
  protected SEARCHABLE_COLUMNS = [
    'documentNumber', 
    'createdBy.nameEn', 
    'createdBy.nameKh', 
    'warehouse.code', 
    'warehouse.nameEn', 
    'warehouse.nameKh',
    'postedBy.nameEn', 
    'postedBy.nameKh', 
    'description',
    'status',
  ];
  protected RELATIONSHIP_FIELDS = [
    'createdBy', 
    'postedBy', 
    'warehouse',
  ];

  constructor(
    @InjectRepository(StockAdjustmentEntity)
    private readonly stockAdjustmentRepository: Repository<StockAdjustmentEntity>,
    @InjectRepository(StockAdjustmentItemEntity)
    private readonly stockAdjustmentItemRepository: Repository<StockAdjustmentItemEntity>,
    private readonly redisService: RedisService,
    private readonly stockService: StockService,
    private readonly stockMovementService: StockMovementService,
  ) {
    super();
  }

  protected get repository(): Repository<StockAdjustmentEntity> {
    return this.stockAdjustmentRepository;
  }

  protected getMapperResponseEntityField(
    entity: StockAdjustmentEntity,
  ): Promise<StockAdjustmentResponseDto> {
    return StockAdjustmentMapper.toDto(entity);
  }

  public async create(dto: CreateStockAdjustmentRequestDto): Promise<StockAdjustmentResponseDto> {
    try {
      let entity = StockAdjustmentMapper.toCreateEntity(dto);
      entity = await this.stockAdjustmentRepository.save(entity);
      return StockAdjustmentMapper.toDto(entity);
    } catch (error) {
      handleError(error);
    }
  }

  public async findAllForSelectOption(): Promise<StockAdjustmentSelectOptionResponseDto[]> {
    try {
      const cacheKey = RedisCacheKeys.STOCK_ADJUSTMENT.SELECT;
      const cachedStockAdjustments = await this.redisService.get<StockAdjustmentSelectOptionResponseDto[]>(cacheKey);

      if (cachedStockAdjustments !== null) return cachedStockAdjustments;

      const entities = await this.stockAdjustmentRepository.find();
      const mappedItems = await Promise.all(
        entities.map((item) => StockAdjustmentMapper.toSelectOptionDto(item)),
      );
      await this.redisService.set<StockAdjustmentSelectOptionResponseDto[]>(cacheKey, mappedItems);
      return mappedItems;
    } catch (error) {
      handleError(error);
    }
  }

  public async findOne(id: string): Promise<StockAdjustmentResponseDto> {
    try {
      const cacheKey = RedisCacheKeys.STOCK_ADJUSTMENT.DETAIL(id);
      const cachedStockAdjustment = await this.redisService.get<StockAdjustmentResponseDto>(cacheKey);
      if (cachedStockAdjustment) return cachedStockAdjustment;
      const entity = await this.stockAdjustmentRepository.findOne({
        where: { id },
        relations:  {
          warehouse: true,
          createdBy: true,
          postedBy: true,
          items: {
            product: true,
          },
        },
      });
      if (!entity) throw new NotFoundException('Stock adjustment not found');
      const mappedStockAdjustment = await StockAdjustmentMapper.toDto(entity);
      await this.redisService.set<StockAdjustmentResponseDto>(cacheKey, mappedStockAdjustment);
      return mappedStockAdjustment;
    } catch (error) {
      handleError(error);
    }
  }

  public async update(id: string, dto: UpdateStockAdjustmentRequestDto): Promise<StockAdjustmentResponseDto> {
    try {
      let entity = await this.stockAdjustmentRepository.findOne({
        where: { id },
        relations: {
          items: true,
        },
      });
      if (!entity) throw new NotFoundException('Stock adjustment not found');
      if (entity.status !== StockStatusEnum.DRAFT) throw new BadRequestException('Only draft adjustments can be updated');
      const existingItemIds = entity.items.map((item) => item.id);
      const dtoItemIds = dto.items?.map((item) => item.id) ?? [];
      const itemsToRemove = dto.items ? existingItemIds.filter(
        (itemId) => !dtoItemIds.includes(itemId),
      ) : [];
      if (itemsToRemove.length > 0) {
        await this.stockAdjustmentItemRepository.softDelete(itemsToRemove);
      }
      entity = StockAdjustmentMapper.toUpdateEntity(entity, dto);
      entity = await this.stockAdjustmentRepository.save(entity);
      await this.redisService.del(RedisCacheKeys.STOCK_ADJUSTMENT.DETAIL(id), RedisCacheKeys.STOCK_ADJUSTMENT.SELECT);
      return StockAdjustmentMapper.toDto(entity);
    } catch (error) { 
      handleError(error);
    }
  }

  public async remove(id: string): Promise<void> {
    try {
      const entity = await this.stockAdjustmentRepository.findOneBy({ id });
      if (!entity) throw new NotFoundException('Stock adjustment not found');
      if (entity.status !== StockStatusEnum.DRAFT) throw new BadRequestException('Only draft adjustments can be deleted');
      await this.stockAdjustmentRepository.softDelete(id);
      await this.redisService.del(RedisCacheKeys.STOCK_ADJUSTMENT.DETAIL(id));
    } catch (error) {
      handleError(error);
    }
  }

  public async posting(dto: StockPostingRequestDto): Promise<void> {
    try {
      const entity = await this.stockAdjustmentRepository.findOne({ 
        where: { 
          id: dto.id,
          status: Not(StockStatusEnum.CANCELLED),
        },
        relations: {
          items: true,
        },
      });
      if (!entity) throw new NotFoundException('Stock adjustment not found');
      if (entity.status !== StockStatusEnum.DRAFT) throw new BadRequestException('Only draft adjustments can be posted or cancelled');
      if (![StockStatusEnum.POSTED, StockStatusEnum.CANCELLED].includes(dto.status)) throw new BadRequestException('Invalid adjustment status');
      await this.stockService.updateStockPostingStatus(
        this.stockAdjustmentRepository, 
        dto.id, 
        dto.status, 
        dto.postedById, 
        'adjustmentQuantity'
      );
      if (dto.status !== 'CANCELLED') {
        const itemDto = entity.items.map((item) => ({
          productId: item.productId,
          warehouseId: entity.warehouseId,
          movementType: StockMovementTypeEnum.ADJUSTMENT,
          referenceType: 'Stock Adjustment',
          referenceId: entity.id,
          quantityChange: item.quantity,
          createdById: dto.postedById,
        }));
        await this.stockMovementService.create(itemDto);
      }
      await this.redisService.del(RedisCacheKeys.STOCK_ADJUSTMENT.DETAIL(dto.id));
    } catch (error) {
      handleError(error);
    }
  }
}
