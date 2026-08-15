import { IsBoolean, IsEnum } from 'class-validator';
import { DataVisibility } from '@prisma/client';

export class UpdatePrivacyDto {
  @IsEnum(DataVisibility) profileVisibility!: DataVisibility;
  @IsEnum(DataVisibility) contactVisibility!: DataVisibility;
  @IsEnum(DataVisibility) currentCompanyVisibility!: DataVisibility;
  @IsEnum(DataVisibility) historyCompanyVisibility!: DataVisibility;
  @IsEnum(DataVisibility) jobSeekingVisibility!: DataVisibility;
  @IsEnum(DataVisibility) opportunityVisibility!: DataVisibility;
  @IsEnum(DataVisibility) visitHistoryVisibility!: DataVisibility;
  @IsBoolean() hideOnlineStatus!: boolean;
  @IsBoolean() hideVisitHistory!: boolean;
  @IsBoolean() searchable!: boolean;
  @IsBoolean() allowDataExport!: boolean;
}
