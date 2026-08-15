import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { IntroductionController } from './introduction.controller.js';
import { IntroductionService } from './introduction.service.js';

@Module({ imports: [AuthModule], controllers: [IntroductionController], providers: [IntroductionService] })
export class IntroductionModule {}
