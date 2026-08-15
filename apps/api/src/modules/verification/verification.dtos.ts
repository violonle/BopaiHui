import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsEmail, IsEnum, IsIn, IsMimeType, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { VerificationType } from '@prisma/client';

export class CreateMaterialUploadDto {
  @IsString() @MinLength(1) @MaxLength(120) fileName!: string;
  @IsMimeType() mimeType!: string;
}

export class CreateVerificationDto {
  @IsEnum(VerificationType) type!: VerificationType;
  @IsString() @MinLength(4) @MaxLength(500) statement!: string;
  @IsOptional() @IsEmail() corporateEmail?: string;
  @IsOptional() @IsString() peerInviterId?: string;
  @IsArray() @ArrayMaxSize(6) @IsString({ each: true }) materialKeys!: string[];
}

export class ReviewVerificationDto {
  @IsIn(['APPROVED', 'REJECTED']) decision!: 'APPROVED' | 'REJECTED';
  @IsOptional() @IsString() @MinLength(2) @MaxLength(300) reason?: string;
}

export class VerificationQueryDto {
  @IsOptional() @IsIn(['PENDING', 'APPROVED', 'REJECTED']) status?: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export class AuditQueryDto {
  @IsOptional() @IsString() resource?: string;
  @IsOptional() @Type(() => Number) limit = 50;
}
