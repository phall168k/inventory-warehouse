import { 
    Controller, 
    Get, 
    Query 
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { 
    ApiBearerAuth,
    ApiForbiddenResponse, 
    ApiOkResponse, 
    ApiTags 
} from '@nestjs/swagger';
import { SWAGGER_TOKEN_NAME } from '@/swagger/config';
import { Permissions } from '@/modules/auth/decorators/permission.decorator';
import { UserResponseDto } from '../system/user/dto/user-response.dto';
import { DashboardService } from './dashboard.service';
import { OfficerDashboardQueryDto } from './dto/dashboard-query-request.dto';
import { OfficerDashboardResponseDto } from './dto/officer-dashboard-response.dto';
import { ManagerDashboardResponseDto } from './dto/manager-dashboard-response.dto';
import { AdminDashboardResponseDto, AdminHealthResponseDto } from './dto/admin-dashboard-response.dto';

@ApiTags('Dashboard')
@ApiBearerAuth(SWAGGER_TOKEN_NAME)
@Controller({ 
    path: 'admin/dashboards', 
    version: '1' 
})
export class DashboardController {
    constructor(
        private readonly dashboardService: DashboardService) {}

    @Get('administrator')
    @Permissions('system-administrator-dashboard')
    @ApiOkResponse({ type: AdminDashboardResponseDto })
    public administrator(@CurrentUser() user: UserResponseDto, @Query() query: OfficerDashboardQueryDto): Promise<AdminDashboardResponseDto> {
        return this.dashboardService.overview(user, query.warehouseId);
    }

    @Get('administrator/health')
    @Permissions('system-administrator-dashboard')
    @ApiOkResponse({ type: AdminHealthResponseDto })
    public administratorHealth(): Promise<AdminHealthResponseDto> {
        return this.dashboardService.health();
    }

    @Get('manager')
    @Permissions('inventory-manager-dashboard')
    @ApiOkResponse({ type: ManagerDashboardResponseDto })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    public manager(@CurrentUser() user: UserResponseDto, @Query() query: OfficerDashboardQueryDto): Promise<ManagerDashboardResponseDto> {
        return this.dashboardService.manager(user.id, query);
    }

    @Get('officer')
    @Permissions('inventory-officer-dashboard')
    @ApiOkResponse({ type: OfficerDashboardResponseDto })
    @ApiForbiddenResponse({ description: 'Forbidden' })
    public officer(
        @CurrentUser() user: UserResponseDto, 
        @Query() query: OfficerDashboardQueryDto
    ): Promise<OfficerDashboardResponseDto> {
        return this.dashboardService.officer(user.id, query);
    }
}
