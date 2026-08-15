import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsPhoneNumber,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  ContentStatus,
  IntegrationType,
  ProjectRisk,
  ProjectStatus,
  UserStatus,
} from '@prisma/client';

export class CreateAdminRoleDto {
  @IsString() @MinLength(2) @MaxLength(40) code!: string;
  @IsString() @MinLength(2) @MaxLength(40) name!: string;
  @IsOptional() @IsString() @MaxLength(200) description?: string;
  @IsArray() @ArrayMaxSize(80) @IsString({ each: true }) permissions!: string[];
}

export class UpdateAdminRoleDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(40) name?: string;
  @IsOptional() @IsString() @MaxLength(200) description?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(80) @IsString({ each: true }) permissions?: string[];
  @IsOptional() @IsBoolean() active?: boolean;
}

export class AssignAdminRolesDto {
  @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) roleIds!: string[];
}

export class UpdateUserStatusDto { @IsEnum(UserStatus) status!: UserStatus; }
export class UpdateCompanyStatusDto { @IsIn(['PENDING', 'VERIFIED']) status!: 'PENDING' | 'VERIFIED'; }
export class UpdateContentStatusDto { @IsEnum(ContentStatus) status!: ContentStatus; }
export class UpdateAdminOpportunityDto { @IsBoolean() removed!: boolean; }

export class CreateProjectDto {
  @IsString() @MinLength(2) @MaxLength(120) name!: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @IsOptional() @IsString() companyId?: string;
  @IsOptional() @IsString() opportunityId?: string;
  @IsOptional() @IsString() ownerId?: string;
  @IsOptional() @IsInt() @Min(0) budget?: number;
  @IsOptional() @IsString() startsAt?: string;
  @IsOptional() @IsString() endsAt?: string;
}

export class UpdateProjectDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) name?: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @IsOptional() @IsString() companyId?: string;
  @IsOptional() @IsString() opportunityId?: string;
  @IsOptional() @IsString() ownerId?: string;
  @IsOptional() @IsEnum(ProjectStatus) status?: ProjectStatus;
  @IsOptional() @IsInt() @Min(0) @Max(100) progress?: number;
  @IsOptional() @IsInt() @Min(0) budget?: number;
  @IsOptional() @IsEnum(ProjectRisk) risk?: ProjectRisk;
  @IsOptional() @IsString() startsAt?: string;
  @IsOptional() @IsString() endsAt?: string;
}

export class UpsertIntegrationDto {
  @IsEnum(IntegrationType) type!: IntegrationType;
  @IsString() @MinLength(2) @MaxLength(60) name!: string;
  @IsString() @MinLength(2) @MaxLength(60) provider!: string;
  @IsBoolean() enabled!: boolean;
  @IsObject() config!: Record<string, unknown>;
  @IsOptional() @IsString() @MaxLength(4000) secret?: string;
}

export class CreateAiModelDto {
  @IsString() integrationId!: string;
  @IsString() @MinLength(1) @MaxLength(120) modelKey!: string;
  @IsString() @MinLength(1) @MaxLength(120) displayName!: string;
  @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) capabilities!: string[];
  @IsOptional() @IsInt() @Min(1) contextWindow?: number;
  @IsOptional() @IsBoolean() enabled?: boolean;
  @IsOptional() @IsBoolean() isDefault?: boolean;
}

export class UpdateAiModelDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(120) displayName?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) capabilities?: string[];
  @IsOptional() @IsInt() @Min(1) contextWindow?: number;
  @IsOptional() @IsBoolean() enabled?: boolean;
  @IsOptional() @IsBoolean() isDefault?: boolean;
}

export class CreateInvitationDto {
  @IsString() @MinLength(2) @MaxLength(120) source!: string;
  @IsInt() @Min(1) @Max(10000) maxUses!: number;
  @IsInt() @Min(1) @Max(365) expiresInDays!: number;
}

export class SeedUserRowDto {
  @IsPhoneNumber('CN') phone!: string;
  @IsString() @MinLength(2) name!: string;
  @IsString() city!: string;
  @IsString() jobTitle!: string;
  @IsString() companyName!: string;
  @IsArray() @IsString({ each: true }) tags!: string[];
}

export class ImportSeedUsersDto {
  @IsOptional() @IsString() invitationCode?: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(500)
  @ValidateNested({ each: true }) @Type(() => SeedUserRowDto) rows!: SeedUserRowDto[];
}
