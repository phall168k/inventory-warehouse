export interface ITransactionCount {
    total: number;
    draft: number;
    posted: number;
    cancelled: number;
}

export interface ITransactionSummary extends ITransactionCount {
    receipts: ITransactionCount;
    issues: ITransactionCount;
    transfers: ITransactionCount;
    adjustements: ITransactionCount; 
}

export interface IStockSummary {
    totalProducts: number;
    instockProducts: number;
    zeroStockPositions: number;
}

export interface IWarehouseSummary {
    totalAssigned: number;
    items: {
        id: string;
        code: string;
        nameEn: string;
    }[];
}

export interface IPendingTransactions {
    total: number;
    receipts: number;
    issues: number;
    transfers: number;
    adjustments: number;
}

export interface IAdminDashboard {
    type: 'ADMIN';
    users: {
        total: number;
        active: number;
        inactive: number;
    };
    system: {
        totalRoles: number;
        totalPermissions: number;
        totalWarehouses: number;
    };
    stock: IStockSummary;
    transactions: ITransactionSummary;
    recentActivities: {
        id: string;
        userId: string | null;
        module: string;
        action: string;
        description: string | null;
        createdAt: Date;
    }[];
}

export interface IManagerDashboard {
    type: 'MANAGER',
    warehouses: IWarehouseSummary;
    stock: IStockSummary;
    transaction: ITransactionCount;
    pendingTransactions: IPendingTransactions;
}

export interface IOfficerDashboard {
    type: 'OFFICER';
    warehouses: IWarehouseSummary;
    stock: IStockSummary;
    myTransactions: ITransactionSummary;
    myPendingTransactions: IPendingTransactions;
}

export type IDashboardResponse =
    | IAdminDashboard
    | IManagerDashboard
    | IOfficerDashboard;

    export interface IDashboardQuery {
    warehouseId?: string;
    startDate?: string;
    endDate?: string;
}