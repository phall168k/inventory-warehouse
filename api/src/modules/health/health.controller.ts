import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SWAGGER_TOKEN_NAME } from '@/swagger/config';
import { Public } from '@nestjs/authentication';

@ApiTags('Health')
@ApiBearerAuth(SWAGGER_TOKEN_NAME)
@Controller({
    path: 'health'
})
export class HealthController {
    constructor(private readonly healthService: HealthService) {}

    @Get()
    @Public()
    public healthCheck() {
        return this.healthService.healthCheck();
    }
}
