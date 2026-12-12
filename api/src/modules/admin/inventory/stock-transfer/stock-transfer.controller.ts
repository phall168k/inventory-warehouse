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
import { StockTransferService } from './stock-transfer.service';
import { CreateStockTransferRequestDto } from './dto/create-stock-transfer-request.dto';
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
import { StockTransferResponseDto } from './dto/stock-transfer-response.dto';
import { CurrentUser } from '@nestjs/authentication';
import { StockPostingRequestDto } from '../stock/dto/stock-posting-request.dto';
import { UserResponseDto } from '../../system/user/dto/user-response.dto';
import { ApiPaginationResponseDto } from '@/common/pagination/dto/api-pagination-response.decorator';
import { PaginationRequestDto } from '@/common/pagination/dto/pagination-request.dto';
import { PaginationResponseDto } from '@/common/pagination/dto/pagination-response.dto';
import { Can } from '@nestjs/authorization';
import { SWAGGER_TOKEN_NAME } from '@/swagger/config';
import { StockTransferSelectOptionResponseDto } from './dto/stock-transfer-select-option-response.dto';
import { UpdateStockTransferRequestDto } from './dto/update-stock-transfer-request.dto';

@ApiTags('Stock transfers')
@ApiBearerAuth(SWAGGER_TOKEN_NAME)
@Controller({
  path: 'admin/inventory/stock-transfers',
  version: '1',
})
export class StockTransferController {
  constructor(private readonly stockTransferService: StockTransferService) {}

  @Post()
  @Permissions('stock-transfer-create')
  @ApiOperation({ summary: 'Create a stock transfer' })
  @ApiOkResponse({ type: StockTransferResponseDto })
  @ApiConflictResponse({ description: 'Stock transfer already created' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden' })
  @ApiInternalServerErrorResponse({ description: 'Server error' })
  public create(@Body() dto: CreateStockTransferRequestDto, @CurrentUser() user: UserResponseDto): Promise<StockTransferResponseDto> {
    return this.stockTransferService.create({
      ...dto,
      createdById: user.id,
    });
  }

  @Post('stock-transfer-posting')
  @Permissions('stock-transfer-posting')
  @ApiOperation({ summary: 'Delete a stock transfer by id' })
  @ApiOkResponse({ description: 'Stock transfer deleted successfully' })
  @ApiNotFoundResponse({ description: 'Product not found' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden' })
  @ApiInternalServerErrorResponse({ description: 'Server error' })
  public posting(@Body() dto: StockPostingRequestDto, @CurrentUser() user: UserResponseDto): Promise<void> {
    return this.stockTransferService.posting({
      ...dto,
      postedById: user.id,
    });
  }

  @Get()
  @Permissions('stock-transfer-read')
  @ApiOperation({ summary: 'Find all stock transfers' })
  @ApiPaginationResponseDto(StockTransferResponseDto)
  public findAll(
    @Query() dto: PaginationRequestDto,
  ): Promise<PaginationResponseDto<StockTransferResponseDto>> {
    return this.stockTransferService.list(dto);
  }

  @Get('select-options')
  @Can.Anyone()
  @ApiOperation({ summary: 'Find all stock transfers for select options' })
  @ApiOkResponse({ type: [StockTransferSelectOptionResponseDto] })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiInternalServerErrorResponse({ description: 'Server error' })
  public findAllForSelectOption(): Promise<StockTransferSelectOptionResponseDto[]> {
    return this.stockTransferService.findAllForSelectOption();
  }

  @Get(':id')
  @Permissions('stock-transfer-read')
  @ApiOperation({ summary: 'Find a stock transfer by id' })
  @ApiOkResponse({ type: StockTransferResponseDto })
  @ApiNotFoundResponse({ description: 'Stock transfer not found' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden' })
  @ApiInternalServerErrorResponse({ description: 'Server error' })
  public findOne(@Param('id', ParseUUIDPipe) id: string): Promise<StockTransferResponseDto> {
    return this.stockTransferService.findOne(id);
  }

  @Put(':id')
  @Permissions('stock-transfer-update')
  @ApiOperation({ summary: 'Update a stock transfer by id' })
  @ApiOkResponse({ type: StockTransferResponseDto })
  @ApiNotFoundResponse({ description: 'Product not found' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden' })
  @ApiInternalServerErrorResponse({ description: 'Server error' })
  public update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateStockTransferRequestDto): Promise<StockTransferResponseDto> {
    return this.stockTransferService.update(id, dto);
  }

  @Delete(':id')
  @Permissions('stock-transfer-delete')
  @ApiOperation({ summary: 'Delete a stock transfer by id' })
  @ApiOkResponse({ description: 'Stock transfer deleted successfully' })
  @ApiNotFoundResponse({ description: 'Product not found' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden' })
  @ApiInternalServerErrorResponse({ description: 'Server error' })
  public remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.stockTransferService.remove(id);
  }
}
