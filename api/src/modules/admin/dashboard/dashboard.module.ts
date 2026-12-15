import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from '../system/user/entities/user.entity';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';
import { RedisModule } from '@/redis/redis.module';

@Module({ 
  imports: [
    RedisModule,
    TypeOrmModule.forFeature([
      UserEntity
    ])
  ], 
  providers: [DashboardService], 
  controllers: [DashboardController] 
})
export class DashboardModule {}
