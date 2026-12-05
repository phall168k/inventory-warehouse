import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Param, 
  Delete, 
  Query, 
  ParseUUIDPipe, 
  Put 
} from '@nestjs/common';
import { StockAdjustmentService } from './stock-adjustment.service';
import { CreateStockAdjustmentRequestDto } from './dto/create-stock-adjustment-request.dto';
import { Permissions } from '@/modules/auth/decorators/permission.decorator';
import { 
  ApiBearerAuth,
  ApiConflictResponse, 
  ApiForbiddenResponse, 
  ApiInternalServerErrorResponse, 
  ApiNotFoundResponse, 
  ApiOkResponse, 
  ApiOperation, 
  ApiTags, 
  ApiUnauthorizedResponse 
} from '@nestjs/swagger';
import { StockAdjustmentResponseDto } from './dto/stock-adjustment-response.dto';
import { CurrentUser } from '@nestjs/authentication';
import { StockPostingRequestDto } from '../stock/dto/stock-posting-request.dto';
import { UserResponseDto } from '../../system/user/dto/user-response.dto';
import { ApiPaginationResponseDto } from '@/common/pagination/dto/api-pagination-response.decorator';
import { PaginationRequestDto } from '@/common/pagination/dto/pagination-request.dto';
import { PaginationResponseDto } from '@/common/pagination/dto/pagination-response.dto';
import { Can } from '@nestjs/authorization';
import { StockAdjustmentSelectOptionResponseDto } from './dto/stock-adjustment-select-option-response.dto';
import { UpdateStockAdjustmentRequestDto } from './dto/update-stock-adjustment.dto';
import { SWAGGER_TOKEN_NAME } from '@/swagger/config';

@ApiTags('Stock adjustment')
@ApiBearerAuth(SWAGGER_TOKEN_NAME)
@Controller({
  path: 'admin/inventory/stock-adjustments',
  version: '1',
})
export class StockAdjustmentController {
  constructor(private readonly stockAdjustmentService: StockAdjustmentService) {}

  @Post()
  @Permissions('stock-adjustment-create')
  @ApiOperation({ summary: 'Create a stock adjustment' })
  @ApiOkResponse({ type: StockAdjustmentResponseDto })
  @ApiConflictResponse({ description: 'Stock rS alreaeceipt already created' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden' })
  @ApiInternalServerErrorResponse({ description: 'Server error' })
  public create(@Body() dto: CreateStockAdjustmentRequestDto, @CurrentUser() user: UserResponseDto): Promise<StockAdjustmentResponseDto> {
    return this.stockAdjustmentService.create({
      ...dto,
      createdById: user.id,
    });
  }

  @Post('stock-adjustment-posting')
  @Permissions('stock-adjustment-posting')
  @ApiOperation({ summary: 'Delete a stock adjustment by id' })
  @ApiOkResponse({ description: 'Stock adjustment deleted successfully' })
  @ApiNotFoundResponse({ description: 'Product not found' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden' })
  @ApiInternalServerErrorResponse({ description: 'Server error' })
  public posting(@Body() dto: StockPostingRequestDto, @CurrentUser() user: UserResponseDto): Promise<void> {
    return this.stockAdjustmentService.posting({
      ...dto,
      postedById: user.id,
    });
  }

  @Get()
  @Permissions('stock-adjustment-read')
  @ApiOperation({ summary: 'Find all stock adjustments' })
  @ApiPaginationResponseDto(StockAdjustmentResponseDto)
  public findAll(
    @Query() dto: PaginationRequestDto,
  ): Promise<PaginationResponseDto<StockAdjustmentResponseDto>> {
    return this.stockAdjustmentService.list(dto);
  }

  @Get('select-options')
  @Can.Anyone()
  @ApiOperation({ summary: 'Find all stock adjustments for select options' })
  @ApiOkResponse({ type: [StockAdjustmentSelectOptionResponseDto] })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiInternalServerErrorResponse({ description: 'Server error' })
  public findAllForSelectOption(): Promise<StockAdjustmentSelectOptionResponseDto[]> {
    return this.stockAdjustmentService.findAllForSelectOption();
  }

  @Get(':id')
  @Permissions('stock-adjustment-read')
  @ApiOperation({ summary: 'Find a stock adjustment by id' })
  @ApiOkResponse({ type: StockAdjustmentResponseDto })
  @ApiNotFoundResponse({ description: 'Stock adjustment not found' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden' })
  @ApiInternalServerErrorResponse({ description: 'Server error' })
  public findOne(@Param('id', ParseUUIDPipe) id: string): Promise<StockAdjustmentResponseDto> {
    return this.stockAdjustmentService.findOne(id);
  }

  @Put(':id')
  @Permissions('stock-adjustment-update')
  @ApiOperation({ summary: 'Update a stock adjustment by id' })
  @ApiOkResponse({ type: StockAdjustmentResponseDto })
  @ApiNotFoundResponse({ description: 'Product not found' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden' })
  @ApiInternalServerErrorResponse({ description: 'Server error' })
  public update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateStockAdjustmentRequestDto): Promise<StockAdjustmentResponseDto> {
    return this.stockAdjustmentService.update(id, dto);
  }

  @Delete(':id')
  @Permissions('stock-adjustment-delete')
  @ApiOperation({ summary: 'Delete a stock adjustment by id' })
  @ApiOkResponse({ description: 'Stock adjustment deleted successfully' })
  @ApiNotFoundResponse({ description: 'Product not found' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden' })
  @ApiInternalServerErrorResponse({ description: 'Server error' })
  public remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.stockAdjustmentService.remove(id);
  }
}
