import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { MessageController } from './message.controller.js';
import { MessageService } from './message.service.js';
import { MessageGateway } from './message.gateway.js';

@Module({ imports: [AuthModule], controllers: [MessageController], providers: [MessageService, MessageGateway], exports: [MessageService] })
export class MessageModule {}
