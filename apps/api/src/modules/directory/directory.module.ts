import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { DirectoryController } from './directory.controller.js';
import { DirectoryService } from './directory.service.js';
import { PrivacyModule } from '../privacy/privacy.module.js';

@Module({ imports: [AuthModule, PrivacyModule], controllers: [DirectoryController], providers: [DirectoryService] })
export class DirectoryModule {}
