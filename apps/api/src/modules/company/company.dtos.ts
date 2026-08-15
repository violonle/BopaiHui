import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsEnum, IsIn, IsInt, IsMimeType, IsOptional, IsString, MaxLength, MinLength, ValidateNested } from 'class-validator';
import { CompanyMembershipRole, CompanyVerificationMaterialType } from '@prisma/client';

export class SearchCompanyDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  q!: string;
}

export class CreateCompanyDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  city?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @MaxLength(30, { each: true })
  industryTags?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  employeeRange?: string;
}

export class CompanyVerificationUploadDto {
  @IsEnum(CompanyVerificationMaterialType)
  type!: CompanyVerificationMaterialType;

  @IsString()
  @MinLength(1)
  @MaxLength(120)
  fileName!: string;

  @IsMimeType()
  mimeType!: string;
}

export class CompanyVerificationMaterialDto {
  @IsEnum(CompanyVerificationMaterialType)
  type!: CompanyVerificationMaterialType;

  @IsString()
  @MinLength(1)
  @MaxLength(300)
  objectKey!: string;
}

export class CreateCompanyVerificationDto {
  @IsString()
  @MinLength(10)
  @MaxLength(1000)
  statement!: string;

  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(2)
  @ValidateNested({ each: true })
  @Type(() => CompanyVerificationMaterialDto)
  materials!: CompanyVerificationMaterialDto[];
}

export class CompanyMemberReviewDto {
  @IsIn(['APPROVE', 'REJECT'])
  decision!: 'APPROVE' | 'REJECT';

  @IsOptional()
  @IsEnum(CompanyMembershipRole)
  role?: CompanyMembershipRole;
}

export class CompanyMemberRoleDto {
  @IsEnum(CompanyMembershipRole)
  role!: CompanyMembershipRole;
}

export class CreateCompanyInvitationDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  inviteeId!: string;

  @IsOptional()
  @IsEnum(CompanyMembershipRole)
  role?: CompanyMembershipRole;

  @IsOptional()
  @IsInt()
  expiresInDays?: number;
}

export class ReviewCompanyVerificationDto {
  @IsIn(['APPROVED', 'REJECTED'])
  decision!: 'APPROVED' | 'REJECTED';

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(300)
  reason?: string;
}

export class CompanyVerificationQueryDto {
  @IsOptional()
  @IsIn(['PENDING', 'APPROVED', 'REJECTED'])
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';
}
