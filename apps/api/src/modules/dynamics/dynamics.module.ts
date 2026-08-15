import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { TopicsModule } from '../topics/topics.module.js';
import { DynamicsController } from './dynamics.controller.js';
import { DynamicsService } from './dynamics.service.js';

@Module({ imports: [AuthModule, TopicsModule], controllers: [DynamicsController], providers: [DynamicsService] })
export class DynamicsModule {}
