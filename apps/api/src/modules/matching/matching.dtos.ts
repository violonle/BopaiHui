import { RecommendationFeedbackType } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

export enum MatchingCategory {
  ALL = 'ALL',
  COOPERATION = 'COOPERATION',
  INTRODUCTION = 'INTRODUCTION',
  PEER = 'PEER',
}

export class InitialMatchingQueryDto {
  @IsOptional()
  @IsEnum(MatchingCategory)
  category: MatchingCategory = MatchingCategory.ALL;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(20)
  batch = 0;
}

export class MatchingFeedbackDto {
  @IsEnum(RecommendationFeedbackType)
  type!: RecommendationFeedbackType;
}
