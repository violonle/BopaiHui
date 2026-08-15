import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { VerificationModule } from '../verification/verification.module.js';
import { CompanyAdminController, CompanyController } from './company.controller.js';
import { CompanyService } from './company.service.js';

@Module({
  imports: [AuthModule, VerificationModule],
  controllers: [CompanyController, CompanyAdminController],
  providers: [CompanyService],
})
export class CompanyModule {}
