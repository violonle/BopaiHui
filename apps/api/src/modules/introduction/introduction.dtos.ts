import { IntroductionUrgency } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateIntroductionDto {
  @IsString() targetId!: string;
  @IsString() intermediaryId!: string;
  @IsString() @MinLength(2) @MaxLength(80) need!: string;
  @IsString() @MinLength(10) @MaxLength(200) reason!: string;
  @IsOptional() @IsString() @MaxLength(200) note?: string;
  @IsOptional() @IsString() @MaxLength(500) generatedCopy?: string;
  @IsOptional() @IsEnum(IntroductionUrgency) urgency: IntroductionUrgency = IntroductionUrgency.NORMAL;
}

export enum IntroductionScope {
  ALL = 'ALL',
  REQUESTED = 'REQUESTED',
  TARGET = 'TARGET',
  INTERMEDIARY = 'INTERMEDIARY',
}

export class IntroductionQueryDto {
  @IsOptional() @IsEnum(IntroductionScope) scope: IntroductionScope = IntroductionScope.ALL;
}
