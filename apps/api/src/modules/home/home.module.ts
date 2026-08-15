import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { HomeController } from './home.controller.js';
import { HomeService } from './home.service.js';
import { TopicsModule } from '../topics/topics.module.js';

@Module({ imports: [AuthModule, TopicsModule], controllers: [HomeController], providers: [HomeService] })
export class HomeModule {}
