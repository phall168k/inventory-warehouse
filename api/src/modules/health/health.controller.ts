import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SWAGGER_TOKEN_NAME } from '@/swagger/config';

@ApiTags('Health')
@ApiBearerAuth(SWAGGER_TOKEN_NAME)
@Controller({
    path: 'health'
})
export class HealthController {
    constructor(private readonly healthService: HealthService) {}

    @Get()
    @Can.Anyone()
    public healthCheck() {
        return this.healthService.healthCheck();
    }
}
