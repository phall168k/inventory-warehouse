import { StockStatusEnum } from "@/modules/admin/inventory/stock-receipt/entities/stock-receipt.entity";

export const stockReceipts = Array.from(
    { length: 11 },
    (_, index) => {
        const sequence = index + 1;

        const items = Array.from(
            { length: 5 },
            (_, itemIndex) => ({
                product: `PRD${String(index * 5 + itemIndex + 1).padStart(5, '0')}`,
                quantity: (itemIndex + 1) * 5,
                unitCost: (itemIndex + 1) * 10,
                note: `ទំនិញទី${itemIndex + 1}`,
            }),
        );

        return {
            documentNumber: `RC26${String(sequence).padStart(6, '0')}`,
            warehouse: `W${String(sequence).padStart(3, '0')}`,
            receiptDate: new Date(),
            referenceNo: `INV${String(sequence).padStart(6, '0')}`,
            description: `ទទួលទំនិញលើកទី ${sequence}`,
            status: StockStatusEnum.DRAFT,
            totalQuantity: items.reduce(
                (total, item) => total + item.quantity,
                0,
            ),
            items,
        };
    },
);