import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { AdminController, InvitationController } from './admin.controller.js';
import { AdminService } from './admin.service.js';
import { InvitationService } from './invitation.service.js';
@Module({ imports: [AuthModule], controllers: [AdminController, InvitationController], providers: [AdminService, InvitationService] })
export class AdminModule {}
