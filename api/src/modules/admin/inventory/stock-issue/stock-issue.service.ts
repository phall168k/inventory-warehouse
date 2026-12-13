import { Injectable, NotFoundException } from '@nestjs/common';
import { UpdateStockIssueRequestDto } from './dto/update-stock-issue-request.dto';
import { BasePaginationService } from '@/common/services/base-pagination.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { handleError } from '@/common/utils/handle-error.util';
import { StockMovementService } from '../stock-movement/stock-movement.service';
import { StockService } from '../stock/stock.service';
import { StockIncreaseRequestDto } from '../stock/dto/stock-increase-request.dto';
import { StockPostingRequestDto } from '../stock/dto/stock-posting-request.dto';
import { RedisCacheKeys } from '@/redis/constants/redis-cache-keys.constants';
import { RedisService } from '@/redis/redis.service';
import { StockMovementTypeEnum } from '../stock-movement/entities/stock-movement.entity';
import { StockIssueEntity } from './entities/stock-issue.entity';
import { StockIssueResponseDto } from './dto/stock-issue-response.dto';
import { StockIssueItemEntity } from './entities/stock-issue-item.entity';
import { StockIssueMapper } from './stock-issue.mapper';
import { CreateStockIssueRequestDto } from './dto/create-stock-issue-request.dto';
import { StockIssueSelectOptionResponseDto } from './dto/stock-issue-select-option-response.dto';
import { StockStatusEnum } from '../stock-receipt/entities/stock-receipt.entity';

@Injectable()
export class StockIssueService extends BasePaginationService<StockIssueEntity, StockIssueResponseDto> {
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
    @InjectRepository(StockIssueEntity)
    private readonly stockIssueRepository: Repository<StockIssueEntity>,
    @InjectRepository(StockIssueItemEntity)
    private readonly stockIssueItemRepository: Repository<StockIssueItemEntity>,
    private readonly stockMovementService: StockMovementService,
    private readonly stockService: StockService,
    private readonly redisService: RedisService,
  ) {
    super();
  }

  protected get repository(): Repository<StockIssueEntity> {
    return this.stockIssueRepository;
  }

  protected getMapperResponseEntityField(
    entity: StockIssueEntity,
  ): Promise<StockIssueResponseDto> {
    return StockIssueMapper.toDto(entity);
  }
  
  public async create(dto: CreateStockIssueRequestDto): Promise<StockIssueResponseDto>  {
    try {
      let entity = StockIssueMapper.toCreateEntity(dto);
      entity = await this.stockIssueRepository.save(entity);
      return StockIssueMapper.toDto(entity);
    } catch (error) {
      handleError(error);
    }
  }

  public async findAllForSelectOption(): Promise<StockIssueSelectOptionResponseDto[]> {
    try {
      const cacheKey = RedisCacheKeys.STOCK_ISSUE.SELECT;
      const cachedStockIssues = await this.redisService.get<StockIssueSelectOptionResponseDto[]>(cacheKey);
     
      if (cachedStockIssues !== null) return cachedStockIssues;

      const entities = await this.stockIssueRepository.find();
      const itemsMapped = await Promise.all(
        entities.map((item) => StockIssueMapper.toSelectOptionDto(item)),
      );
      await this.redisService.set<StockIssueSelectOptionResponseDto[]>(cacheKey, itemsMapped);
      return itemsMapped;
    } catch (error) {
      handleError(error);
    }
  }

  public async findOne(id: string): Promise<StockIssueResponseDto> {
    try {
      const cacheKey = RedisCacheKeys.STOCK_ISSUE.DETAIL(id);
      const cachedStockIssue = await this.redisService.get<StockIssueResponseDto>(cacheKey);
      
      if (cachedStockIssue) return cachedStockIssue;

      const entity = await this.stockIssueRepository.findOne({
        where: { id },
        relations: {
          warehouse: true,
          createdBy: true,
          postedBy: true,
          items: {
            product: true,
          },
        },
      });
      if (!entity) throw new NotFoundException('Stock issue not found');
      const mappedStockIssue = await StockIssueMapper.toDto(entity);
      await this.redisService.set<StockIssueResponseDto>(cacheKey, mappedStockIssue);
      return mappedStockIssue;
    } catch (error) {
      handleError(error);
    }
  }

  public async update(id: string, dto: UpdateStockIssueRequestDto): Promise<StockIssueResponseDto> {
    try {
      let entity = await this.stockIssueRepository.findOne({
        where: { id },
        relations: {
          items: true,
        },
      });
      if (!entity) throw new NotFoundException('Stock issue not found');
      const existingItemIds = entity.items.map((item) => item.id);
      const dtoItemIds = dto.items?.map((item) => item.id) ?? [];
      const itemsToRemove = existingItemIds.filter(
        (itemId) => !dtoItemIds.includes(itemId),
      );
      if (itemsToRemove.length > 0) {
        await this.stockIssueItemRepository.softDelete(itemsToRemove);
      }
      entity = StockIssueMapper.toUpdateEntity(entity, dto);
      entity = await this.stockIssueRepository.save(entity);
      await this.redisService.del(RedisCacheKeys.STOCK_ISSUE.DETAIL(id), RedisCacheKeys.STOCK_ISSUE.SELECT);
      return StockIssueMapper.toDto(entity);
    } catch (error) {
      handleError(error);
    }
  }

  public async remove(id: string): Promise<void> {
    try {
      const entity = await this.stockIssueRepository.findOneBy({ id });
      if (!entity) throw new NotFoundException('Stock issue not found');
      await this.stockIssueRepository.softDelete(id);
      await this.redisService.del(RedisCacheKeys.STOCK_ISSUE.DETAIL(id), RedisCacheKeys.STOCK_ISSUE.SELECT);
    } catch (error) {
      handleError(error);
    }
  }

  public async posting(dto: StockPostingRequestDto): Promise<void> {
    try {
      const entity = await this.stockIssueRepository.findOne({ 
        where: { 
          id: dto.id,
          status: Not(StockStatusEnum.CANCELLED),
        },
        relations: {
          items: true,
        },
      });
      if (!entity) throw new NotFoundException('Stock issue not found');
      await this.stockService.updateStockPostingStatus(
        this.stockIssueRepository, 
        dto.id, 
        dto.status, 
        dto.postedById, 
        'issueQuantity'
      );
      if (dto.status !== 'CANCELLED') {
        const itemDto = entity.items.map((item) => ({
          productId: item.productId,
          warehouseId: entity.warehouseId,
          movementType: StockMovementTypeEnum.ISSUE,
          referenceType: 'Stock Issue',
          referenceId: entity.id,
          quantityChange: item.quantity,
          createdById: dto.postedById,
        }));
        await this.stockMovementService.create(itemDto);
      }
      await this.redisService.del(RedisCacheKeys.STOCK_ISSUE.DETAIL(dto.id));
    } catch (error) {
      handleError(error);
    }
  }
}
