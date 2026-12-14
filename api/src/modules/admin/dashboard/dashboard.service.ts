import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserEntity } from '../system/user/entities/user.entity';
import { OfficerDashboardQueryDto } from './dto/dashboard-query-request.dto';
import { 
    OfficerDashboardResponseDto, 
    OfficerDashboardStockAlertDto 
} from './dto/officer-dashboard-response.dto';

@Injectable()
export class DashboardService {
    constructor(
        @InjectRepository(UserEntity) 
        private readonly users: Repository<UserEntity>
    ) { }

    async officer(userId: string, query: OfficerDashboardQueryDto): Promise<OfficerDashboardResponseDto> {
        for (const value of [query.startDate, query.endDate]) {
            if (value && (Number.isNaN(Date.parse(`${value}T00:00:00Z`)) || new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) !== value)) {
                throw new BadRequestException('Invalid date');
            }
        }

        if (query.startDate && query.endDate && query.startDate > query.endDate) throw new BadRequestException('Start date must not be after end date');

        const user = await this.users.findOne({ 
            where: { 
                id: userId 
            }, 
            relations: { 
                warehouses: true 
            }, 
        });
        if (!user) throw new ForbiddenException();
        const warehouses = (await user.warehouses).map(({ id, code, nameEn, nameKh }) => ({ id, code, nameEn, nameKh }));
        const assignedIds = warehouses.map(warehouse => warehouse.id);

        if (query.warehouseId && !assignedIds.includes(query.warehouseId)) throw new ForbiddenException('Warehouse is not assigned to you');
        
        const ids = query.warehouseId ? [query.warehouseId] : assignedIds;
        const params = [userId, ids, query.startDate ?? null, query.endDate ?? null];
        // Each source represents one document; transfers can match either endpoint but are counted once.
        const sources = [
            [
                'stock_receipts', 
                'Receipt', 
                'warehouse_id'
            ],
            [
                'stock_issues', 
                'Issue', 
                'warehouse_id'
            ],
            [
                'stock_transfers', 
                'Transfer', 
                null
            ],
            [
                'stock_adjustments', 
                'Adjustment', 
                'warehouse_id'
            ],
        ];
        const union = sources.map(([table, type, warehouse]) => `SELECT id, document_number, status::text, created_at, '${type}' AS type FROM admin.${table} WHERE deleted_at IS NULL AND created_by_id = $1 AND ${warehouse ? `${warehouse} = ANY($2::uuid[])` : '(from_warehouse_id = ANY($2::uuid[]) OR to_warehouse_id = ANY($2::uuid[]))'} AND ($3::date IS NULL OR created_at >= $3::date) AND ($4::date IS NULL OR created_at < $4::date + interval '1 day')`).join(' UNION ALL ');
        const [statistics, breakdown, trend, recent, alerts, openings] = await Promise.all([
            this.users.query(`SELECT count(*)::int AS total, count(*) FILTER (WHERE status = 'DRAFT')::int AS draft, count(*) FILTER (WHERE status = 'POSTED')::int AS posted, count(*) FILTER (WHERE status = 'CANCELLED')::int AS cancelled FROM (${union}) d`, params),
            this.users.query(`SELECT type, count(*)::int AS total FROM (${union}) d GROUP BY type`, params),
            this.users.query(`SELECT to_char(created_at::date, 'YYYY-MM-DD') AS date, count(*)::int AS total FROM (${union}) d GROUP BY created_at::date ORDER BY created_at::date`, params),
            this.users.query(`SELECT id, document_number AS "documentNumber", status, type, created_at AS "createdAt" FROM (${union}) d ORDER BY created_at DESC, id DESC LIMIT 10`, params),
            this.users.query(`SELECT s.id, p.name_en AS "productName", p.name_kh AS "productNameKh", p.code AS "productCode", w.name_en AS "warehouseName", w.name_kh AS "warehouseNameKh", (s.receive_quantity + s.transfer_quantity + s.adjustment_quantity - s.issue_quantity)::float AS balance, s.min_stock::float AS "minStock" FROM admin.stocks s JOIN admin.products p ON p.id = s.product_id AND p.deleted_at IS NULL JOIN admin.warehouses w ON w.id = s.warehouse_id AND w.deleted_at IS NULL WHERE s.deleted_at IS NULL AND s.warehouse_id = ANY($1::uuid[]) AND (s.receive_quantity + s.transfer_quantity + s.adjustment_quantity - s.issue_quantity) <= s.min_stock ORDER BY balance, p.name_en`, [ids]),
            this.users.query(`SELECT count(*)::int AS total FROM admin.stock_movements WHERE deleted_at IS NULL AND movement_type = 'OPENING' AND created_by_id = $1 AND warehouse_id = ANY($2::uuid[]) AND ($3::date IS NULL OR created_at >= $3::date) AND ($4::date IS NULL OR created_at < $4::date + interval '1 day')`, params),
        ]);
        return { type: 'OFFICER', warehouses, statistics: statistics[0], breakdown, openingMovements: openings[0].total, trend, recent, lowStock: alerts.filter((item: OfficerDashboardStockAlertDto) => item.balance > 0), outOfStock: alerts.filter((item: OfficerDashboardStockAlertDto) => item.balance <= 0) };
    }
}
