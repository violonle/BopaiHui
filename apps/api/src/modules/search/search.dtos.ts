import { Seniority } from '@prisma/client';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export enum SearchType {
  ALL = 'ALL',
  PEOPLE = 'PEOPLE',
  COMPANIES = 'COMPANIES',
  OPPORTUNITIES = 'OPPORTUNITIES',
  PROJECTS = 'PROJECTS',
  ARTICLES = 'ARTICLES',
}

export enum SearchSort {
  RELEVANCE = 'RELEVANCE',
  RECENT = 'RECENT',
}

export class SearchQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  q = '';

  @IsOptional()
  @IsEnum(SearchType)
  type: SearchType = SearchType.ALL;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsEnum(Seniority)
  seniority?: Seniority;

  @IsOptional()
  @IsString()
  industry?: string;

  @IsOptional()
  @IsString()
  function?: string;

  @IsOptional()
  @IsString()
  companyId?: string;

  @IsOptional()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  verified?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  hasCommonConnections?: boolean;

  @IsOptional()
  @IsEnum(SearchSort)
  sort: SearchSort = SearchSort.RELEVANCE;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;
}
