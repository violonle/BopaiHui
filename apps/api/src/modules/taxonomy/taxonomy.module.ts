import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { TaxonomyController } from './taxonomy.controller.js';

@Module({ imports: [AuthModule], controllers: [TaxonomyController] })
export class TaxonomyModule {}
