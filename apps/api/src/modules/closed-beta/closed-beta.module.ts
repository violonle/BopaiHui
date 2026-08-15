import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { ClosedBetaController } from './closed-beta.controller.js';
import { ClosedBetaService } from './closed-beta.service.js';

@Module({ imports: [AuthModule], controllers: [ClosedBetaController], providers: [ClosedBetaService] })
export class ClosedBetaModule {}
