import { OpportunityType, OpportunityVisibility } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateOpportunityDto {
  @IsEnum(OpportunityType)
  type!: OpportunityType;
}

export class UpdateOpportunityDto {
  @IsOptional() @IsEnum(OpportunityType) type?: OpportunityType;
  @IsOptional() @IsString() @MaxLength(60) title?: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsString() companyId?: string | null;
  @IsOptional() @IsString() @MaxLength(40) city?: string | null;
  @IsOptional() @IsArray() @ArrayMaxSize(5) @IsString({ each: true }) @MaxLength(30, { each: true }) tags?: string[];
  @IsOptional() @IsArray() @ArrayMaxSize(8) @IsString({ each: true }) @MaxLength(40, { each: true }) targetRoles?: string[];
  @IsOptional() @IsArray() @ArrayMaxSize(8) @IsString({ each: true }) @MaxLength(40, { each: true }) targetCompanyTypes?: string[];
  @IsOptional() @IsEnum(OpportunityVisibility) visibility?: OpportunityVisibility;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(1000000000) budgetMin?: number | null;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(1000000000) budgetMax?: number | null;
  @IsOptional() @IsDateString() expiresAt?: string | null;
}

export enum OpportunityScope {
  RECOMMENDED = 'RECOMMENDED',
  MINE = 'MINE',
  ARCHIVED = 'ARCHIVED',
}

export class OpportunityQueryDto {
  @IsOptional() @IsEnum(OpportunityScope) scope: OpportunityScope = OpportunityScope.RECOMMENDED;
  @IsOptional() @IsEnum(OpportunityType) type?: OpportunityType;
  @IsOptional() @IsString() @MaxLength(40) city?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit = 20;
}

export enum MatchTarget {
  ALL = 'ALL',
  PEOPLE = 'PEOPLE',
  COMPANIES = 'COMPANIES',
}

export class OpportunityMatchQueryDto {
  @IsOptional() @IsEnum(MatchTarget) target: MatchTarget = MatchTarget.ALL;
  @IsOptional() @Transform(({ value }) => value === 'true') @IsBoolean() verified?: boolean;
  @IsOptional() @Transform(({ value }) => value === 'true') @IsBoolean() connected?: boolean;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(100) minScore = 0;
}
