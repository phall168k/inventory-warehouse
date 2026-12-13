import { PartialType } from '@nestjs/swagger';
import { CreateStockIssueRequestDto } from './create-stock-issue-request.dto';

export class UpdateStockIssueRequestDto extends PartialType(CreateStockIssueRequestDto) {}
