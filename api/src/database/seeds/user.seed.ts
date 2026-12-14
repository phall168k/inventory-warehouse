interface SeedUser {
    nameEn: string;
    nameKh: string;
    username: string;
    email: string;
    password: string;
    isActive: boolean;
    isSuperUser: boolean | null;
    roles: string[];
    warehouses: string[];
}

const generateWarehouseCodes = (
    start: number,
    end: number,
): string[] => {
    return Array.from(
        { length: end - start + 1 },
        (_, index) => `W${String(start + index).padStart(3, '0')}`,
    );
};

export const users: SeedUser[] = [
    {
        nameEn: 'Admin',
        nameKh: 'អេដមីន',
        username: 'admin',
        email: 'admin@gmail.com',
        password: '123',
        isActive: true,
        isSuperUser: true,
        roles: [],
        warehouses: [],
    },
    {
        nameEn: 'Sok Dara',
        nameKh: 'សុខ ដារ៉ា',
        username: 'sok.dara',
        email: 'sok.dara@gmail.com',
        password: '123',
        isActive: true,
        isSuperUser: null,
        roles: [
            'Inventory Manager',
        ],
        warehouses: generateWarehouseCodes(1, 11),
    },
    {
        nameEn: 'Phall',
        nameKh: 'ផល',
        username: 'phall',
        email: 'phall@gmail.com',
        password: '123',
        isActive: true,
        isSuperUser: null,
        roles: [
            'Inventory Officer',
        ],
        warehouses: generateWarehouseCodes(1, 6),
    },
    {
        nameEn: 'Chan Sothida',
        nameKh: 'ចាន់ សុធីតា',
        username: 'chan.sothida',
        email: 'chan.sothida@gmail.com',
        password: '123',
        isActive: true,
        isSuperUser: null,
        roles: [
            'Inventory Officer',
        ],
        warehouses: generateWarehouseCodes(7, 11),
    },
];