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
        nameEn: 'Phall',
        nameKh: 'ផល',
        username: 'phall',
        email: 'phall@gmail.com',
        password: '123',
        isActive: true,
        isSuperUser: null,
        roles: [
            'Purchase Officer',
            'User Manager',
        ],
        warehouses: [
            'W001',
            'W002'
        ],
    },
]