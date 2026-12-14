export const permissions = [
    {
        name: 'Dashboard',
        children: [
            'system-administrator-dashboard',
            'inventory-manager-dashboard',
            'inventory-officer-dashboard',
        ],
    },
    {
        name: 'Role',
        children: [
            'role-read',
            'role-create',
            'role-update',
            'role-delete',
        ],
    },
    {
        name: 'User',
        children: [
            'user-read',
            'user-create',
            'user-update',
            'user-delete',
        ],
    },
    {
        name: 'Warehouse',
        children: [
            'warehouse-read',
            'warehouse-create',
            'warehouse-update',
            'warehouse-delete',
        ],
    },
    {
        name: 'Category',
        children: [
            'category-read',
            'category-create',
            'category-update',
            'category-delete',
        ],
    },
    {
        name: 'Uom',
        children: [
            'uom-read',
            'uom-create',
            'uom-update',
            'uom-delete',
        ],
    },
    { 
        name: 'Product', 
        children: [
            'product-read', 
            'product-create', 
            'product-update', 
            'product-delete'
        ], 
    },
    { 
        name: 'Stock', 
        children: [
            'stock-read', 
            'stock-update', 
            'stock-delete'
        ], 
    },
    { 
        name: 'Stock movement', 
        children: [
            'stock-read', 
        ], 
    },
    { 
        name: 'Stock receipt', 
        children: [
            'stock-receipt-read', 
            'stock-receipt-create', 
            'stock-receipt-update', 
            'stock-receipt-delete',
            'stock-receipt-posting',
        ], 
    },
    { 
        name: 'Stock adjustment', 
        children: [
            'stock-adjustment-read', 
            'stock-adjustment-create', 
            'stock-adjustment-update', 
            'stock-adjustment-delete',
            'stock-adjustment-posting',
        ], 
    },
    { 
        name: 'Stock transfer', 
        children: [
            'stock-transfer-read', 
            'stock-transfer-create', 
            'stock-transfer-update', 
            'stock-transfer-delete',
            'stock-transfer-posting',
        ], 
    },
    { 
        name: 'Stock Issue', 
        children: [
            'stock-issue-read', 
            'stock-issue-create', 
            'stock-issue-update', 
            'stock-issue-delete',
            'stock-issue-posting',
        ], 
    },
];