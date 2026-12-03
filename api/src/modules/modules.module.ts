import { Module } from '@nestjs/common';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    HealthModule,
    AuthModule, 
    AdminModule, 
  ]
})
export class ModulesModule {}
