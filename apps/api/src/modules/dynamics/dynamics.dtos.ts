import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export enum DynamicTypeDto {
  TEXT = 'TEXT',
  COMPANY = 'COMPANY',
  OPPORTUNITY = 'OPPORTUNITY',
}

export enum DynamicsViewTypeDto {
  ALL = 'ALL',
  PERSONAL = 'PERSONAL',
  TOPIC = 'TOPIC',
  COMPANY = 'COMPANY',
  OPPORTUNITY = 'OPPORTUNITY',
}

export class CreateDynamicDto {
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  content!: string;

  @IsOptional()
  @IsEnum(DynamicTypeDto)
  type?: DynamicTypeDto;

  @IsOptional()
  @IsString()
  companyId?: string;

  @IsOptional()
  @IsString()
  opportunityId?: string;
}

export class DynamicsQueryDto {
  @IsOptional()
  @IsEnum(DynamicsViewTypeDto)
  type?: DynamicsViewTypeDto;
}
