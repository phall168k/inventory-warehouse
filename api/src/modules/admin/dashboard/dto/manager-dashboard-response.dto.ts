import { ApiProperty } from '@nestjs/swagger';
import {
    OfficerDashboardBreakdownDto,
    OfficerDashboardStatisticsDto,
    OfficerDashboardWarehouseDto,
} from './officer-dashboard-response.dto';

export class ManagerDashboardInventoryDto {
    @ApiProperty({ 
        description: 'Distinct products with stock positions in the selected warehouses.' 
    })
    products: number;

    @ApiProperty({ 
        description: 'Stock positions with a positive balance at or below the minimum.' 
    })
    lowStock: number;

    @ApiProperty({ 
        description: 'Stock positions with a zero or negative balance.' 
    })
    outOfStock: number;
}

export class ManagerDashboardWeeklyDto {
    @ApiProperty({ 
        type: String, 
        format: 'date', 
        description: 'Start date of the week.' 
    })
    week: string;

    @ApiProperty()
    receipts: number;

    @ApiProperty()
    issues: number;
}

export class ManagerDashboardOfficerDto {
    @ApiProperty({ 
        format: 'uuid' 
    })
    id: string;

    @ApiProperty()
    nameEn: string;

    @ApiProperty()
    nameKh: string;

    @ApiProperty({ 
        type: [String], 
        description: 'Assigned warehouse codes within the selected scope.' 
    })
    warehouses: string[];

    @ApiProperty()
    draft: number;

    @ApiProperty()
    posted: number;

    @ApiProperty({ 
        description: 'Total documents, including cancelled documents.' 
    })
    total: number;
}

export class ManagerDashboardResponseDto {
    @ApiProperty({ enum: ['MANAGER'] })
    type: 'MANAGER';

    @ApiProperty({ 
        type: [OfficerDashboardWarehouseDto] 
    })
    warehouses: OfficerDashboardWarehouseDto[];

    @ApiProperty({ 
        type: OfficerDashboardStatisticsDto
     })
    statistics: OfficerDashboardStatisticsDto;

    @ApiProperty({ 
        type: ManagerDashboardInventoryDto 
    })
    inventory: ManagerDashboardInventoryDto;

    @ApiProperty({ 
        type: [OfficerDashboardBreakdownDto],
        description: 'Document counts grouped by transaction type.' 
    })
    breakdown: OfficerDashboardBreakdownDto[];

    @ApiProperty({ 
        type: [OfficerDashboardBreakdownDto], 
        description: 'Draft document counts grouped by transaction type.' 
    })
    pending: OfficerDashboardBreakdownDto[];

    @ApiProperty({ 
        type: [ManagerDashboardWeeklyDto], 
        description: 'Up to four most recent weeks with receipt or issue activity, in chronological order.' 
    })
    weekly: ManagerDashboardWeeklyDto[];

    @ApiProperty({ 
        type: [ManagerDashboardOfficerDto] 
    })
    officers: ManagerDashboardOfficerDto[];
}
