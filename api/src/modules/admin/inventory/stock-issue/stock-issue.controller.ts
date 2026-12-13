import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Put, 
  Param, 
  Delete, 
  Query,
  ParseUUIDPipe
} from '@nestjs/common';
import { CreateStockIssueRequestDto } from './dto/create-stock-issue-request.dto';
import { UpdateStockIssueRequestDto } from './dto/update-stock-issue-request.dto';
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
import { SWAGGER_TOKEN_NAME } from '@/swagger/config';
import { StockIssueResponseDto } from './dto/stock-issue-response.dto';
import { CurrentUser } from '@nestjs/authentication';
import { UserResponseDto } from '../../system/user/dto/user-response.dto';
import { Permissions } from '@/modules/auth/decorators/permission.decorator';
import { PaginationRequestDto } from '@/common/pagination/dto/pagination-request.dto';
import { ApiPaginationResponseDto } from '@/common/pagination/dto/api-pagination-response.decorator';
import { PaginationResponseDto } from '@/common/pagination/dto/pagination-response.dto';
import { Can } from '@nestjs/authorization';
import { StockIssueSelectOptionResponseDto } from './dto/stock-issue-select-option-response.dto';
import { StockIssueService } from './stock-issue.service';
import { StockPostingRequestDto } from '../stock/dto/stock-posting-request.dto';

@ApiTags('Stock Issues')
@ApiBearerAuth(SWAGGER_TOKEN_NAME)
@Controller({
  path: 'admin/inventory/stock-issues',
  version: '1',
})
export class StockReceivingController {
  constructor(private readonly stockIssueService: StockIssueService) {}

  @Post()
  @Permissions('stock-issue-create')
  @ApiOperation({ summary: 'Create a stock issue' })
  @ApiOkResponse({ type: StockIssueResponseDto })
  @ApiConflictResponse({ description: 'Stock issue already created' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden' })
  @ApiInternalServerErrorResponse({ description: 'Server error' })
  public create(@Body() dto: CreateStockIssueRequestDto, @CurrentUser() user: UserResponseDto): Promise<StockIssueResponseDto> {
    return this.stockIssueService.create({
      ...dto,
      createdById: user.id,
    });
  }

  @Post('stock-issue-posting')
  @Permissions('stock-issue-posting-cancel')
  @ApiOperation({ summary: 'Delete a stock issue by id' })
  @ApiOkResponse({ description: 'Stock issue deleted successfully' })
  @ApiNotFoundResponse({ description: 'Product not found' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden' })
  @ApiInternalServerErrorResponse({ description: 'Server error' })
  public posting(@Body() dto: StockPostingRequestDto, @CurrentUser() user: UserResponseDto): Promise<void> {
    return this.stockIssueService.posting({
      ...dto,
      postedById: user.id,
    });
  }

  @Get()
  @Permissions('stock-issue-read')
  @ApiOperation({ summary: 'Find all stock issues' })
  @ApiPaginationResponseDto(StockIssueResponseDto)
  public findAll(
    @Query() dto: PaginationRequestDto,
  ): Promise<PaginationResponseDto<StockIssueResponseDto>> {
    return this.stockIssueService.list(dto);
  }

  @Get('select-options')
  @Can.Anyone()
  @ApiOperation({ summary: 'Find all stock issues for select options' })
  @ApiOkResponse({ type: [StockIssueSelectOptionResponseDto] })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiInternalServerErrorResponse({ description: 'Server error' })
  public findAllForSelectOption(): Promise<StockIssueSelectOptionResponseDto[]> {
    return this.stockIssueService.findAllForSelectOption();
  }

  @Get(':id')
  @Permissions('stock-issue-read')
  @ApiOperation({ summary: 'Find a stock issue by id' })
  @ApiOkResponse({ type: StockIssueResponseDto })
  @ApiNotFoundResponse({ description: 'Stock issue not found' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden' })
  @ApiInternalServerErrorResponse({ description: 'Server error' })
  public findOne(@Param('id', ParseUUIDPipe) id: string): Promise<StockIssueResponseDto> {
    return this.stockIssueService.findOne(id);
  }

  @Put(':id')
  @Permissions('stock-issue-update')
  @ApiOperation({ summary: 'Update a stock issue by id' })
  @ApiOkResponse({ type: StockIssueResponseDto })
  @ApiNotFoundResponse({ description: 'Product not found' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden' })
  @ApiInternalServerErrorResponse({ description: 'Server error' })
  public update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateStockIssueRequestDto): Promise<StockIssueResponseDto> {
    return this.stockIssueService.update(id, dto);
  }

  @Delete(':id')
  @Permissions('stock-issue-delete')
  @ApiOperation({ summary: 'Delete a stock issue by id' })
  @ApiOkResponse({ description: 'Stock issue deleted successfully' })
  @ApiNotFoundResponse({ description: 'Product not found' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden' })
  @ApiInternalServerErrorResponse({ description: 'Server error' })
  public remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.stockIssueService.remove(id);
  }
}
