import {
    IsOptional,
    IsUUID,
    Matches,
} from 'class-validator';

export class OfficerDashboardQueryDto {
    @IsOptional()
    @IsUUID()
    warehouseId?: string;

    @IsOptional()
    @Matches(/^\d{4}-\d{2}-\d{2}$/)
    startDate?: string;

    @IsOptional()
    @Matches(/^\d{4}-\d{2}-\d{2}$/)
    endDate?: string;
}