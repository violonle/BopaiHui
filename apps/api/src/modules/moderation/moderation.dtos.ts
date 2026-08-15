import { IsEnum, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ModerationAction, ReportStatus, ReportTargetType } from '@prisma/client';
export class CreateReportDto {
  @IsEnum(ReportTargetType) targetType!: ReportTargetType;
  @IsString() targetId!: string;
  @IsString() @MinLength(2) @MaxLength(80) reason!: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
}
export class ResolveReportDto {
  @IsIn(['RESOLVED', 'DISMISSED']) status!: 'RESOLVED' | 'DISMISSED';
  @IsEnum(ModerationAction) action!: ModerationAction;
  @IsString() @MinLength(2) @MaxLength(500) note!: string;
}
export class ReportQueryDto { @IsOptional() @IsEnum(ReportStatus) status?: ReportStatus; }
