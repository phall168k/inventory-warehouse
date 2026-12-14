import { ApiProperty } from '@nestjs/swagger';
import { StockStatusEnum } from '../../inventory/stock-receipt/entities/stock-receipt.entity';

export enum OfficerTransactionType {
    RECEIPT = 'Receipt',
    ISSUE = 'Issue',
    TRANSFER = 'Transfer',
    ADJUSTMENT = 'Adjustment',
}

export class OfficerDashboardWarehouseDto {
    @ApiProperty({ format: 'uuid' })
    id: string;

    @ApiProperty()
    code: string;

    @ApiProperty()
    nameEn: string;

    @ApiProperty()
    nameKh: string;
}

export class OfficerDashboardStatisticsDto {
    @ApiProperty()
    total: number;

    @ApiProperty()
    draft: number;

    @ApiProperty()
    posted: number;

    @ApiProperty()
    cancelled: number;
}

export class OfficerDashboardBreakdownDto {
    @ApiProperty({ enum: OfficerTransactionType })
    type: OfficerTransactionType;

    @ApiProperty()
    total: number;
}

export class OfficerDashboardTrendDto {
    @ApiProperty({ type: String, format: 'date', example: '2026-12-14' })
    date: string;

    @ApiProperty()
    total: number;
}

export class OfficerDashboardRecentTransactionDto {
    @ApiProperty({ format: 'uuid' })
    id: string;

    @ApiProperty()
    documentNumber: string;

    @ApiProperty({ enum: OfficerTransactionType })
    type: OfficerTransactionType;

    @ApiProperty({ enum: StockStatusEnum })
    status: StockStatusEnum;

    @ApiProperty({ type: String, format: 'date-time' })
    createdAt: Date;
}

export class OfficerDashboardStockAlertDto {
    @ApiProperty({ format: 'uuid' })
    id: string;

    @ApiProperty()
    productName: string;

    @ApiProperty()
    productNameKh: string;

    @ApiProperty()
    productCode: string;

    @ApiProperty()
    warehouseName: string;

    @ApiProperty()
    warehouseNameKh: string;

    @ApiProperty()
    balance: number;

    @ApiProperty()
    minStock: number;
}

export class OfficerDashboardResponseDto {
    @ApiProperty({ enum: ['OFFICER'] })
    type: 'OFFICER';

    @ApiProperty({ type: [OfficerDashboardWarehouseDto] })
    warehouses: OfficerDashboardWarehouseDto[];

    @ApiProperty({ type: OfficerDashboardStatisticsDto })
    statistics: OfficerDashboardStatisticsDto;

    @ApiProperty({ type: [OfficerDashboardBreakdownDto] })
    breakdown: OfficerDashboardBreakdownDto[];

    @ApiProperty({ description: 'Opening stock movements, excluded from document counts.' })
    openingMovements: number;

    @ApiProperty({ type: [OfficerDashboardTrendDto] })
    trend: OfficerDashboardTrendDto[];

    @ApiProperty({ type: [OfficerDashboardRecentTransactionDto] })
    recent: OfficerDashboardRecentTransactionDto[];

    @ApiProperty({ type: [OfficerDashboardStockAlertDto] })
    lowStock: OfficerDashboardStockAlertDto[];

    @ApiProperty({ type: [OfficerDashboardStockAlertDto] })
    outOfStock: OfficerDashboardStockAlertDto[];
}
