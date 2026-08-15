import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { ModerationAdminController, ModerationController } from './moderation.controller.js';
import { ModerationService } from './moderation.service.js';
@Module({ imports: [AuthModule], controllers: [ModerationController, ModerationAdminController], providers: [ModerationService] })
export class ModerationModule {}
