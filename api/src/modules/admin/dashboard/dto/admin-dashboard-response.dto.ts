import { ApiProperty } from '@nestjs/swagger';
import { OfficerDashboardWarehouseDto, OfficerDashboardStockAlertDto } from './officer-dashboard-response.dto';

class AdminUsersDto {
  @ApiProperty() total: number;
  @ApiProperty() active: number;
  @ApiProperty() inactive: number;
}
class AdminSystemDto {
  @ApiProperty() roles: number;
  @ApiProperty() permissions: number;
}
class AdminMasterDto {
  @ApiProperty() products: number;
  @ApiProperty() categories: number;
  @ApiProperty() uoms: number;
  @ApiProperty() warehouses: number;
}
class AdminInventoryDto {
  @ApiProperty() positions: number;
  @ApiProperty() products: number;
  @ApiProperty() lowStock: number;
  @ApiProperty() outOfStock: number;
}
class AdminRoleDistributionDto {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() nameEn: string;
  @ApiProperty() nameKh: string;
  @ApiProperty() users: number;
}
class AdminTransactionDto {
  @ApiProperty({ enum: ['Receipt', 'Issue', 'Transfer', 'Adjustment'] }) type: string;
  @ApiProperty() total: number;
  @ApiProperty() draft: number;
  @ApiProperty() posted: number;
  @ApiProperty() cancelled: number;
}
class AdminWarehouseStatisticsDto extends OfficerDashboardWarehouseDto {
  @ApiProperty() positions: number;
  @ApiProperty() products: number;
  @ApiProperty() lowStock: number;
  @ApiProperty() outOfStock: number;
}
export class AdminDashboardResponseDto {
  @ApiProperty({ type: [OfficerDashboardWarehouseDto] }) warehouses: OfficerDashboardWarehouseDto[];
  @ApiProperty({ type: AdminUsersDto }) users: AdminUsersDto;
  @ApiProperty({ type: AdminSystemDto }) system: AdminSystemDto;
  @ApiProperty({ type: AdminMasterDto }) master: AdminMasterDto;
  @ApiProperty({ type: [AdminRoleDistributionDto] }) roleDistribution: AdminRoleDistributionDto[];
  @ApiProperty({ type: AdminInventoryDto }) inventory: AdminInventoryDto;
  @ApiProperty({ type: [AdminTransactionDto] }) transactions: AdminTransactionDto[];
  @ApiProperty({ type: [AdminWarehouseStatisticsDto] }) warehouseStats: AdminWarehouseStatisticsDto[];
  @ApiProperty({ type: [OfficerDashboardStockAlertDto], description: 'First 100 stock positions ordered by product and warehouse.' }) stockBalances: OfficerDashboardStockAlertDto[];
}
export class AdminHealthResponseDto {
  @ApiProperty({ enum: ['healthy'] }) api: 'healthy';
  @ApiProperty({ enum: ['healthy', 'unhealthy'] }) postgres: 'healthy' | 'unhealthy';
  @ApiProperty({ enum: ['healthy', 'unhealthy'] }) redis: 'healthy' | 'unhealthy';
  @ApiProperty({ enum: ['healthy', 'unhealthy'] }) minio: 'healthy' | 'unhealthy';
}
