import { DashboardTransactionTypeEnum } from '../enums/dashboard-transaction-type.enum';

export interface ITransactionStatistics {
    total: number;
    draft: number;
    posted: number;
    cancelled: number;
}

export interface IOfficerTransactionSummary
    extends ITransactionStatistics {
    openings: ITransactionStatistics;
    receipts: ITransactionStatistics;
    issues: ITransactionStatistics;
    transfers: ITransactionStatistics;
    adjustments: ITransactionStatistics;
}

export interface IOfficerWarehouse {
    id: string;
    code: string;
    nameEn: string;
    nameKh: string;
}

export interface ITransactionTrend {
    date: string;
    total: number;
}

export interface IRecentTransaction {
    id: string;
    type: DashboardTransactionTypeEnum;
    status: string;
    warehouseId: string | null;
    fromWarehouseId: string | null;
    toWarehouseId: string | null;
    createdAt: Date;
}

export interface ILowStockItem {
    id: string;
    productId: string;
    warehouseId: string;
    balance: number;
    minStock: number;
}