export const RedisCacheKeys = {
    USER: {
        DETAIL: (id: string) => `user:detail:${id}`,
        SELECT: 'user:select',
    },
    CATEGORY: {
        DETAIL: (id: string) => `category:detail:${id}`,
        SELECT: 'category:select',
    },
    UOM: {
        DETAIL: (id: string) => `uom:detail:${id}`,
        SELECT: 'uom:select',
    },
    PRODUCT: {
        DETAIL: (id: string) => `product:detail:${id}`,
        SELECT: 'product:select',
    },
    WAREHOUSE: {
        DETAIL: (id: string) => `warehouse:detail:${id}`,
    },
    STOCK_RECEIPT: {
        DETAIL: (id: string) => `stock-receipt:detail:${id}`,
        SELECT: 'stock-receipt:select',
    },
    STOCK_ADJUSTMENT: {
        DETAIL: (id: string) => `stock-adjustment:detail:${id}`,
        SELECT: 'stock-adjustment:select',
    },
    STOCK_TRANSFER: {
        DETAIL: (id: string) => `stock-transfer:detail:${id}`,
        SELECT: 'stock-transfer:select',
    },
    STOCK_ISSUE: {
        DETAIL: (id: string) => `stock-issue:detail:${id}`,
        SELECT: 'stock-issue:select',
    },
}