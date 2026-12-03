import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Health')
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
