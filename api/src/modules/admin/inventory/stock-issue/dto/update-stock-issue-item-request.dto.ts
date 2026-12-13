import { PartialType } from "@nestjs/swagger";
import { CreateStockIssueItemRequestDto } from "./create-stock-issue-item-request.dto";

export class UpdateStockIssueItemRequestDto extends PartialType(CreateStockIssueItemRequestDto) {}