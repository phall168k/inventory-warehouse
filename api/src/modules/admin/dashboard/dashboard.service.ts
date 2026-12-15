import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserEntity } from '../system/user/entities/user.entity';
import { OfficerDashboardQueryDto } from './dto/dashboard-query-request.dto';
import { ManagerDashboardResponseDto } from './dto/manager-dashboard-response.dto';
import { 
    OfficerDashboardResponseDto, 
    OfficerDashboardStockAlertDto 
} from './dto/officer-dashboard-response.dto';
import { RedisService } from '@/redis/redis.service';
import { ConfigService } from '@nestjs/config';
import { AdminDashboardResponseDto, AdminHealthResponseDto } from './dto/admin-dashboard-response.dto';

@Injectable()
export class DashboardService {
    constructor(
        @InjectRepository(UserEntity) 
        private readonly users: Repository<UserEntity>,
        private readonly redis: RedisService,
        private readonly config: ConfigService,
    ) { }

    public async officer(
        userId: string,
        query: OfficerDashboardQueryDto,
    ): Promise<OfficerDashboardResponseDto> {
        // ==========================================
        // 1. Validate date range
        // ==========================================
        for (const date of [query.startDate, query.endDate]) {
            if (
            date &&
            (
                Number.isNaN(Date.parse(`${date}T00:00:00Z`)) ||
                new Date(`${date}T00:00:00Z`)
                .toISOString()
                .slice(0, 10) !== date
            )
            ) {
            throw new BadRequestException('Invalid date');
            }
        }

        if (
            query.startDate &&
            query.endDate &&
            query.startDate > query.endDate
        ) {
            throw new BadRequestException(
            'Start date must not be after end date',
            );
        }

        // ==========================================
        // 2. Get user and assigned warehouses
        // ==========================================
        const user = await this.users.findOne({
            where: {
            id: userId,
            },
            relations: {
            warehouses: true,
            },
        });

        if (!user) {
            throw new ForbiddenException();
        }

        const warehouses = (await user.warehouses).map(
            ({ id, code, nameEn, nameKh }) => ({
            id,
            code,
            nameEn,
            nameKh,
            }),
        );

        const assignedWarehouseIds = warehouses.map(
            (warehouse) => warehouse.id,
        );

        // ==========================================
        // 3. Validate warehouse access
        // ==========================================
        if (
            query.warehouseId &&
            !assignedWarehouseIds.includes(query.warehouseId)
        ) {
            throw new ForbiddenException(
            'Warehouse is not assigned to you',
            );
        }

        const warehouseIds = query.warehouseId
            ? [query.warehouseId]
            : assignedWarehouseIds;

        const params = [
            userId,
            warehouseIds,
            query.startDate ?? null,
            query.endDate ?? null,
        ];

        // ==========================================
        // 4. Define transaction sources
        // ==========================================
        const sources = [
            {
            table: 'stock_receipts',
            type: 'Receipt',
            warehouseColumn: 'warehouse_id',
            },
            {
            table: 'stock_issues',
            type: 'Issue',
            warehouseColumn: 'warehouse_id',
            },
            {
            table: 'stock_transfers',
            type: 'Transfer',
            warehouseColumn: null,
            },
            {
            table: 'stock_adjustments',
            type: 'Adjustment',
            warehouseColumn: 'warehouse_id',
            },
        ];

        // ==========================================
        // 5. Build transaction UNION query
        // ==========================================
        // Each source represents one document.
        // Transfers can match either warehouse but are counted once.

        const transactionUnion = sources
            .map(({ table, type, warehouseColumn }) => {
            const warehouseCondition = warehouseColumn
                ? `${warehouseColumn} = ANY($2::uuid[])`
                : `
                    (
                    from_warehouse_id = ANY($2::uuid[])
                    OR to_warehouse_id = ANY($2::uuid[])
                    )
                `;

            return `
                SELECT
                id,
                document_number,
                status::text,
                created_at,
                '${type}' AS type
                FROM admin.${table}
                WHERE deleted_at IS NULL
                AND created_by_id = $1
                AND ${warehouseCondition}
                AND (
                    $3::date IS NULL
                    OR created_at >= $3::date
                )
                AND (
                    $4::date IS NULL
                    OR created_at < $4::date + INTERVAL '1 day'
                )
            `;
            })
            .join(' UNION ALL ');

        // ==========================================
        // 6. Define stock balance formula
        // ==========================================
        const stockBalance = `
            (
            s.receive_quantity
            + s.transfer_quantity
            + s.adjustment_quantity
            - s.issue_quantity
            )
        `;

        // ==========================================
        // 7. Fetch dashboard data
        // ==========================================
        const [
            statistics,
            breakdown,
            trend,
            recentTransactions,
            stockAlerts,
            openingMovements,
        ] = await Promise.all([
            // ----------------------------------------
            // Transaction statistics
            // ----------------------------------------
            this.users.query(
            `
                SELECT
                COUNT(*)::int AS total,

                COUNT(*) FILTER (
                    WHERE status = 'DRAFT'
                )::int AS draft,

                COUNT(*) FILTER (
                    WHERE status = 'POSTED'
                )::int AS posted,

                COUNT(*) FILTER (
                    WHERE status = 'CANCELLED'
                )::int AS cancelled

                FROM (${transactionUnion}) d
            `,
            params,
            ),

            // ----------------------------------------
            // Transaction breakdown by type
            // ----------------------------------------
            this.users.query(
            `
                SELECT
                type,
                COUNT(*)::int AS total
                FROM (${transactionUnion}) d
                GROUP BY type
            `,
            params,
            ),

            // ----------------------------------------
            // Daily transaction trend
            // ----------------------------------------
            this.users.query(
            `
                SELECT
                TO_CHAR(
                    created_at::date,
                    'YYYY-MM-DD'
                ) AS date,

                COUNT(*)::int AS total

                FROM (${transactionUnion}) d

                GROUP BY created_at::date
                ORDER BY created_at::date
            `,
            params,
            ),

            // ----------------------------------------
            // Recent transactions
            // ----------------------------------------
            this.users.query(
            `
                SELECT
                id,
                document_number AS "documentNumber",
                status,
                type,
                created_at AS "createdAt"

                FROM (${transactionUnion}) d

                ORDER BY
                created_at DESC,
                id DESC

                LIMIT 10
            `,
            params,
            ),

            // ----------------------------------------
            // Low stock and out-of-stock alerts
            // ----------------------------------------
            this.users.query(
            `
                SELECT
                s.id,
                p.name_en AS "productName",
                p.name_kh AS "productNameKh",
                p.code AS "productCode",
                w.name_en AS "warehouseName",
                w.name_kh AS "warehouseNameKh",
                ${stockBalance}::float AS balance,
                s.min_stock::float AS "minStock"

                FROM admin.stocks s

                INNER JOIN admin.products p
                ON p.id = s.product_id
                AND p.deleted_at IS NULL

                INNER JOIN admin.warehouses w
                ON w.id = s.warehouse_id
                AND w.deleted_at IS NULL

                WHERE s.deleted_at IS NULL
                AND s.warehouse_id = ANY($1::uuid[])
                AND ${stockBalance} <= s.min_stock

                ORDER BY
                balance,
                p.name_en
            `,
            [warehouseIds],
            ),

            // ----------------------------------------
            // Opening stock movements
            // ----------------------------------------
            this.users.query(
            `
                SELECT
                COUNT(*)::int AS total

                FROM admin.stock_movements

                WHERE deleted_at IS NULL
                AND movement_type = 'OPENING'
                AND created_by_id = $1
                AND warehouse_id = ANY($2::uuid[])
                AND (
                    $3::date IS NULL
                    OR created_at >= $3::date
                )
                AND (
                    $4::date IS NULL
                    OR created_at < $4::date + INTERVAL '1 day'
                )
            `,
            params,
            ),
        ]);

        // ==========================================
        // 8. Classify stock alerts
        // ==========================================
        const lowStock = stockAlerts.filter(
            (item: OfficerDashboardStockAlertDto) => item.balance > 0,
        );

        const outOfStock = stockAlerts.filter(
            (item: OfficerDashboardStockAlertDto) => item.balance <= 0,
        );

        // ==========================================
        // 9. Return dashboard response
        // ==========================================
        return {
            type: 'OFFICER',
            warehouses,
            statistics: statistics[0],
            breakdown,
            openingMovements: openingMovements[0].total,
            trend,
            recent: recentTransactions,
            lowStock,
            outOfStock,
        };
    }

    public async manager(userId: string, query: OfficerDashboardQueryDto): Promise<ManagerDashboardResponseDto> {
        // ==========================================
        // 1. Validate date range
        // ==========================================
        for (const date of [query.startDate, query.endDate]) {
            if (
            date &&
            (
                Number.isNaN(Date.parse(`${date}T00:00:00Z`)) ||
                new Date(`${date}T00:00:00Z`)
                .toISOString()
                .slice(0, 10) !== date
            )
            ) {
            throw new BadRequestException('Invalid date');
            }
        }

        if (
            query.startDate &&
            query.endDate &&
            query.startDate > query.endDate
        ) {
            throw new BadRequestException(
            'Start date must not be after end date',
            );
        }

        // ==========================================
        // 2. Get assigned warehouses
        // ==========================================
        const warehouses: {
            id: string;
            code: string;
            nameEn: string;
            nameKh: string;
        }[] = await this.users.query(
            `
            SELECT DISTINCT
                w.id,
                w.code,
                w.name_en AS "nameEn",
                w.name_kh AS "nameKh"
            FROM admin.warehouses w
            LEFT JOIN admin.users_warehouses uw
                ON uw.warehouse_id = w.id
                AND uw.user_id = $1
            WHERE w.deleted_at IS NULL
                AND (
                w.manager_id = $1
                OR uw.user_id = $1
                )
            ORDER BY w.code
            `,
            [userId],
        );

        const assignedWarehouseIds = warehouses.map(
            (warehouse) => warehouse.id,
        );

        // ==========================================
        // 3. Validate warehouse access
        // ==========================================
        if (
            query.warehouseId &&
            !assignedWarehouseIds.includes(query.warehouseId)
        ) {
            throw new ForbiddenException(
            'Warehouse is not assigned to you',
            );
        }

        const warehouseIds = query.warehouseId
            ? [query.warehouseId]
            : assignedWarehouseIds;

        const params = [
            warehouseIds,
            query.startDate ?? null,
            query.endDate ?? null,
        ];

        // ==========================================
        // 4. Define transaction sources
        // ==========================================
        const sources = [
            {
            table: 'stock_receipts',
            type: 'Receipt',
            warehouseColumn: 'warehouse_id',
            },
            {
            table: 'stock_issues',
            type: 'Issue',
            warehouseColumn: 'warehouse_id',
            },
            {
            table: 'stock_transfers',
            type: 'Transfer',
            warehouseColumn: null,
            },
            {
            table: 'stock_adjustments',
            type: 'Adjustment',
            warehouseColumn: 'warehouse_id',
            },
        ];

        // ==========================================
        // 5. Build transaction UNION query
        // ==========================================
        const transactionUnion = sources
            .map(({ table, type, warehouseColumn }) => {
            const warehouseCondition = warehouseColumn
                ? `${warehouseColumn} = ANY($1::uuid[])`
                : `
                    (
                    from_warehouse_id = ANY($1::uuid[])
                    OR to_warehouse_id = ANY($1::uuid[])
                    )
                `;

            return `
                SELECT
                id,
                document_number,
                status::text,
                created_at,
                created_by_id,
                '${type}' AS type
                FROM admin.${table}
                WHERE deleted_at IS NULL
                AND ${warehouseCondition}
                AND (
                    $2::date IS NULL
                    OR created_at >= $2::date
                )
                AND (
                    $3::date IS NULL
                    OR created_at < $3::date + INTERVAL '1 day'
                )
            `;
            })
            .join(' UNION ALL ');

        // ==========================================
        // 6. Define stock balance formula
        // ==========================================
        const stockBalance = `
            (
            s.receive_quantity
            + s.transfer_quantity
            + s.adjustment_quantity
            - s.issue_quantity
            )
        `;

        // ==========================================
        // 7. Fetch dashboard data
        // ==========================================
        const [
            summary,
            breakdown,
            pending,
            weekly,
            officers,
            inventory,
        ] = await Promise.all([
            // ----------------------------------------
            // Transaction statistics
            // ----------------------------------------
            this.users.query(
            `
                SELECT
                COUNT(*)::int AS total,

                COUNT(*) FILTER (
                    WHERE status = 'DRAFT'
                )::int AS draft,

                COUNT(*) FILTER (
                    WHERE status = 'POSTED'
                )::int AS posted,

                COUNT(*) FILTER (
                    WHERE status = 'CANCELLED'
                )::int AS cancelled

                FROM (${transactionUnion}) d
            `,
            params,
            ),

            // ----------------------------------------
            // Transaction breakdown by type
            // ----------------------------------------
            this.users.query(
            `
                SELECT
                type,
                COUNT(*)::int AS total
                FROM (${transactionUnion}) d
                GROUP BY type
            `,
            params,
            ),

            // ----------------------------------------
            // Pending transactions
            // ----------------------------------------
            this.users.query(
            `
                SELECT
                type,
                COUNT(*)::int AS total
                FROM (${transactionUnion}) d
                WHERE status = 'DRAFT'
                GROUP BY type
            `,
            params,
            ),

            // ----------------------------------------
            // Weekly receipt and issue statistics
            // ----------------------------------------
            this.users.query(
            `
                SELECT
                TO_CHAR(
                    DATE_TRUNC('week', created_at),
                    'YYYY-MM-DD'
                ) AS week,

                COUNT(*) FILTER (
                    WHERE type = 'Receipt'
                )::int AS receipts,

                COUNT(*) FILTER (
                    WHERE type = 'Issue'
                )::int AS issues

                FROM (${transactionUnion}) d
                WHERE type IN ('Receipt', 'Issue')
                GROUP BY DATE_TRUNC('week', created_at)
                ORDER BY DATE_TRUNC('week', created_at) DESC
                LIMIT 4
            `,
            params,
            ),

            // ----------------------------------------
            // Inventory officer performance
            // ----------------------------------------
            this.users.query(
            `
                SELECT
                u.id,
                u.name_en AS "nameEn",
                u.name_kh AS "nameKh",

                COUNT(d.id)::int AS total,

                COUNT(*) FILTER (
                    WHERE d.status = 'DRAFT'
                )::int AS draft,

                COUNT(*) FILTER (
                    WHERE d.status = 'POSTED'
                )::int AS posted,

                ARRAY(
                    SELECT DISTINCT
                    w.code
                    FROM admin.users_warehouses uw
                    INNER JOIN admin.warehouses w
                    ON w.id = uw.warehouse_id
                    AND w.deleted_at IS NULL
                    WHERE uw.user_id = u.id
                    AND w.id = ANY($1::uuid[])
                    ORDER BY w.code
                ) AS warehouses

                FROM admin.users u

                LEFT JOIN (${transactionUnion}) d
                ON u.id = d.created_by_id

                WHERE u.deleted_at IS NULL

                AND EXISTS (
                    SELECT 1
                    FROM admin.users_warehouses ua
                    WHERE ua.user_id = u.id
                    AND ua.warehouse_id = ANY($1::uuid[])
                )

                AND EXISTS (
                    SELECT 1
                    FROM admin.users_roles ur

                    INNER JOIN admin.roles_permissions rp
                    ON rp.role_id = ur.role_id

                    INNER JOIN admin.permissions p
                    ON p.id = rp.permission_id

                    WHERE ur.user_id = u.id
                    AND p.name = 'inventory-officer-dashboard'
                    AND p.deleted_at IS NULL
                )

                GROUP BY
                u.id,
                u.name_en,
                u.name_kh

                ORDER BY
                total DESC,
                u.name_en
            `,
            params,
            ),

            // ----------------------------------------
            // Inventory statistics
            // ----------------------------------------
            this.users.query(
            `
                SELECT
                COUNT(DISTINCT s.product_id)::int AS products,

                COUNT(*) FILTER (
                    WHERE ${stockBalance} > 0
                    AND ${stockBalance} <= s.min_stock
                )::int AS "lowStock",

                COUNT(*) FILTER (
                    WHERE ${stockBalance} <= 0
                )::int AS "outOfStock"

                FROM admin.stocks s

                INNER JOIN admin.products p
                ON p.id = s.product_id
                AND p.deleted_at IS NULL

                WHERE s.deleted_at IS NULL
                AND s.warehouse_id = ANY($1::uuid[])
            `,
            [warehouseIds],
            ),
        ]);

        // ==========================================
        // 8. Return dashboard response
        // ==========================================
        return {
            type: 'MANAGER',
            warehouses,
            statistics: summary[0],
            breakdown,
            pending,
            weekly: weekly.reverse(),
            officers,
            inventory: inventory[0],
        };
    }

    private readonly HEALTH_CHECK_TIMEOUT = 2500;
    private readonly MINIO_HEALTH_TIMEOUT = 2000;

    private readonly stockBalanceExpression = `
    (
        s.receive_quantity
        + s.transfer_quantity
        + s.adjustment_quantity
        - s.issue_quantity
    )
    `;

    // ======================================================
    // Dashboard Overview
    // ======================================================

    public async overview(
        user: Pick<UserEntity, 'id' | 'isSuperUser'>,
        warehouseId?: string,
    ): Promise<AdminDashboardResponseDto> {
        const warehouses = await this.getAuthorizedWarehouses(user);

        const allowedWarehouseIds = warehouses.map(
            (warehouse) => warehouse.id,
        );

        if (warehouseId && !allowedWarehouseIds.includes(warehouseId)) {
            throw new ForbiddenException('Warehouse is not authorized');
        }

        const warehouseIds = warehouseId
            ? [warehouseId]
            : allowedWarehouseIds;

        const [
            users,
            system,
            master,
            roleDistribution,
            inventory,
            transactions,
            warehouseStats,
            stockBalances,
        ] = await Promise.all([
            this.getUserStats(),
            this.getSystemStats(),
            this.getMasterStats(),
            this.getRoleDistribution(),
            this.getInventoryStats(warehouseIds),
            this.getTransactionStats(warehouseIds),
            this.getWarehouseStats(warehouseIds),
            this.getStockBalances(warehouseIds),
        ]);

        return {
            warehouses,
            users,
            system,
            master,
            roleDistribution,
            inventory,
            transactions,
            warehouseStats,
            stockBalances,
        };
    }

    // ======================================================
    // Warehouse Authorization
    // ======================================================

    private async getAuthorizedWarehouses(
        user: Pick<UserEntity, 'id' | 'isSuperUser'>,
    ): Promise<AdminDashboardResponseDto['warehouses']> {
        return this.users.query(
            `
            SELECT DISTINCT
                w.id,
                w.code,
                w.name_en AS "nameEn",
                w.name_kh AS "nameKh"
            FROM admin.warehouses w

            LEFT JOIN admin.users_warehouses uw
                ON uw.warehouse_id = w.id
                AND uw.user_id = $1

            WHERE w.deleted_at IS NULL
                AND (
                $2::boolean
                OR w.manager_id = $1
                OR uw.user_id = $1
                )

            ORDER BY w.code
            `,
            [user.id, user.isSuperUser === true],
        );
    }

    // ======================================================
    // User Statistics
    // ======================================================

    private async getUserStats(): Promise<AdminDashboardResponseDto['users']> {
        const [result] = await this.users.query(`
            SELECT
            COUNT(*)::int AS total,

            COUNT(*) FILTER (
                WHERE is_active
            )::int AS active,

            COUNT(*) FILTER (
                WHERE NOT is_active
            )::int AS inactive

            FROM admin.users
            WHERE deleted_at IS NULL
        `);

        return result;
    }

    // ======================================================
    // System Statistics
    // ======================================================

    private async getSystemStats(): Promise<AdminDashboardResponseDto['system']> {
        const [result] = await this.users.query(`
            SELECT
            (
                SELECT COUNT(*)::int
                FROM admin.roles
                WHERE deleted_at IS NULL
            ) AS roles,

            (
                SELECT COUNT(*)::int
                FROM admin.permissions
                WHERE deleted_at IS NULL
            ) AS permissions
        `);

        return result;
    }

    // ======================================================
    // Master Data Statistics
    // ======================================================

    private async getMasterStats(): Promise<AdminDashboardResponseDto['master']> {
        const [result] = await this.users.query(`
            SELECT
            (
                SELECT COUNT(*)::int
                FROM admin.products
                WHERE deleted_at IS NULL
            ) AS products,

            (
                SELECT COUNT(*)::int
                FROM admin.categories
                WHERE deleted_at IS NULL
            ) AS categories,

            (
                SELECT COUNT(*)::int
                FROM admin.uoms
                WHERE deleted_at IS NULL
            ) AS uoms,

            (
                SELECT COUNT(*)::int
                FROM admin.warehouses
                WHERE deleted_at IS NULL
            ) AS warehouses
        `);

        return result;
    }

    // ======================================================
    // Role Distribution
    // ======================================================

    private async getRoleDistribution(): Promise<AdminDashboardResponseDto['roleDistribution']> {
        return this.users.query(`
            SELECT
            r.id,
            r.name_en AS "nameEn",
            r.name_kh AS "nameKh",
            COUNT(u.id)::int AS users

            FROM admin.roles r

            LEFT JOIN admin.users_roles ur
            ON ur.role_id = r.id

            LEFT JOIN admin.users u
            ON u.id = ur.user_id
            AND u.deleted_at IS NULL

            WHERE r.deleted_at IS NULL

            GROUP BY r.id

            ORDER BY
            users DESC,
            r.name_en
        `);
    }

    // ======================================================
    // Inventory Statistics
    // ======================================================

    private async getInventoryStats(
        warehouseIds: string[],
    ): Promise<AdminDashboardResponseDto['inventory']> {
        const balance = this.stockBalanceExpression;

        const [result] = await this.users.query(
            `
            SELECT
                COUNT(*)::int AS positions,

                COUNT(DISTINCT s.product_id)::int AS products,

                COUNT(*) FILTER (
                WHERE ${balance} > 0
                    AND ${balance} <= s.min_stock
                )::int AS "lowStock",

                COUNT(*) FILTER (
                WHERE ${balance} <= 0
                )::int AS "outOfStock"

            FROM admin.stocks s

            INNER JOIN admin.products p
                ON p.id = s.product_id
                AND p.deleted_at IS NULL

            WHERE s.deleted_at IS NULL
                AND s.warehouse_id = ANY($1::uuid[])
            `,
            [warehouseIds],
        );

        return result;
    }

    // ======================================================
    // Stock Transaction Statistics
    // ======================================================

    private async getTransactionStats(
        warehouseIds: string[],
    ): Promise<AdminDashboardResponseDto['transactions']> {
        return this.users.query(
            `
            WITH transactions AS (
                SELECT
                status::text AS status,
                'Receipt' AS type

                FROM admin.stock_receipts

                WHERE deleted_at IS NULL
                AND warehouse_id = ANY($1::uuid[])

                UNION ALL

                SELECT
                status::text AS status,
                'Issue' AS type

                FROM admin.stock_issues

                WHERE deleted_at IS NULL
                AND warehouse_id = ANY($1::uuid[])

                UNION ALL

                SELECT
                status::text AS status,
                'Transfer' AS type

                FROM admin.stock_transfers

                WHERE deleted_at IS NULL
                AND (
                    from_warehouse_id = ANY($1::uuid[])
                    OR to_warehouse_id = ANY($1::uuid[])
                )

                UNION ALL

                SELECT
                status::text AS status,
                'Adjustment' AS type

                FROM admin.stock_adjustments

                WHERE deleted_at IS NULL
                AND warehouse_id = ANY($1::uuid[])
            )

            SELECT
                type,

                COUNT(*)::int AS total,

                COUNT(*) FILTER (
                WHERE status = 'DRAFT'
                )::int AS draft,

                COUNT(*) FILTER (
                WHERE status = 'POSTED'
                )::int AS posted,

                COUNT(*) FILTER (
                WHERE status = 'CANCELLED'
                )::int AS cancelled

            FROM transactions

            GROUP BY type

            ORDER BY type
            `,
            [warehouseIds],
        );
    }

    // ======================================================
    // Warehouse Statistics
    // ======================================================

    private async getWarehouseStats(
        warehouseIds: string[],
    ): Promise<AdminDashboardResponseDto['warehouseStats']> {
        const balance = this.stockBalanceExpression;

        return this.users.query(
            `
            SELECT
                w.id,
                w.code,
                w.name_en AS "nameEn",
                w.name_kh AS "nameKh",

                COUNT(s.id)::int AS positions,

                COUNT(DISTINCT s.product_id)::int AS products,

                COUNT(s.id) FILTER (
                WHERE ${balance} > 0
                    AND ${balance} <= s.min_stock
                )::int AS "lowStock",

                COUNT(s.id) FILTER (
                WHERE ${balance} <= 0
                )::int AS "outOfStock"

            FROM admin.warehouses w

            LEFT JOIN admin.stocks s
                ON s.warehouse_id = w.id
                AND s.deleted_at IS NULL
                AND EXISTS (
                SELECT 1
                FROM admin.products p
                WHERE p.id = s.product_id
                    AND p.deleted_at IS NULL
                )

            WHERE w.deleted_at IS NULL
                AND w.id = ANY($1::uuid[])

            GROUP BY w.id

            ORDER BY w.code
            `,
            [warehouseIds],
        );
    }

    // ======================================================
    // Stock Balances
    // ======================================================

    private async getStockBalances(
        warehouseIds: string[],
    ): Promise<AdminDashboardResponseDto['stockBalances']> {
        const balance = this.stockBalanceExpression;

        return this.users.query(
            `
            SELECT
                s.id,
                p.code AS "productCode",
                p.name_en AS "productName",
                p.name_kh AS "productNameKh",
                w.name_en AS "warehouseName",
                w.name_kh AS "warehouseNameKh",
                ${balance}::float AS balance,
                s.min_stock::float AS "minStock"

            FROM admin.stocks s

            INNER JOIN admin.products p
                ON p.id = s.product_id
                AND p.deleted_at IS NULL

            INNER JOIN admin.warehouses w
                ON w.id = s.warehouse_id
                AND w.deleted_at IS NULL

            WHERE s.deleted_at IS NULL
                AND s.warehouse_id = ANY($1::uuid[])

            ORDER BY
                p.name_en,
                w.code

            LIMIT 100
            `,
            [warehouseIds],
        );
    }

    // ======================================================
    // System Health
    // ======================================================

    public async health(): Promise<AdminHealthResponseDto> {
        const [postgres, redis, minio] = await Promise.all([
            this.check(() => this.checkPostgres()),
            this.check(() => this.checkRedis()),
            this.check(() => this.checkMinio()),
        ]);

        return {
            api: 'healthy',
            postgres,
            redis,
            minio,
        };
    }

    // ======================================================
    // Health Check Helper
    // ======================================================

    private async check(
        operation: () => Promise<boolean>,
    ): Promise<'healthy' | 'unhealthy'> {
        let timer: ReturnType<typeof setTimeout> | undefined;

        try {
            const timeout = new Promise<boolean>((resolve) => {
                timer = setTimeout(
                    () => resolve(false),
                    this.HEALTH_CHECK_TIMEOUT,
                );
            });

            const result = await Promise.race([
                operation(),
                timeout,
            ]);

            return result ? 'healthy' : 'unhealthy';
        } catch {
            return 'unhealthy';
        } finally {
            if (timer !== undefined) {
                clearTimeout(timer);
            }
        }
    }

    // ======================================================
    // PostgreSQL Health Check
    // ======================================================

    private async checkPostgres(): Promise<boolean> {
        await this.users.query('SELECT 1');

        return true;
    }

    // ======================================================
    // Redis Health Check
    // ======================================================

    private async checkRedis(): Promise<boolean> {
        return this.redis.ping();
    }

    // ======================================================
    // MinIO Health Check
    // ======================================================

    private async checkMinio(): Promise<boolean> {
        const endpoint = this.config.get<string>('MINIO_ENDPOINT');
        const port = this.config.get<string>('MINIO_PORT');

        const useSSL =
            this.config.get<string>('MINIO_USE_SSL') === 'true';

        if (!endpoint) {
            return false;
        }

        const protocol = useSSL ? 'https' : 'http';

        const url = new URL(`${protocol}://${endpoint}`);

        if (port) {
            url.port = String(port);
        }

        url.pathname = '/minio/health/live';

        const response = await fetch(url, {
            method: 'GET',
            signal: AbortSignal.timeout(this.MINIO_HEALTH_TIMEOUT),
        });

        return response.ok;
    }
}
