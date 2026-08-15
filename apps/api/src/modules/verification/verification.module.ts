import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { PrivateObjectStorageService } from './private-object-storage.service.js';
import { VerificationAdminController, VerificationController } from './verification.controller.js';
import { VerificationService } from './verification.service.js';

@Module({ imports: [AuthModule], controllers: [VerificationController, VerificationAdminController], providers: [VerificationService, PrivateObjectStorageService], exports: [VerificationService, PrivateObjectStorageService] })
export class VerificationModule {}
