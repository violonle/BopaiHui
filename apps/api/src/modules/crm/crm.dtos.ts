import { CrmFollowUpType, CrmStage } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsEnum, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
export class CreateCrmRecordDto{
  @IsOptional()@IsString() companyId?:string;@IsOptional()@IsString() contactId?:string;@IsOptional()@IsString() opportunityId?:string;
  @IsString()@MaxLength(120) title!:string;@IsEnum(CrmStage) stage!:CrmStage;@IsOptional()@IsInt()@Min(0) estimatedAmount?:number;@IsOptional()@IsBoolean() priority?:boolean;@IsOptional()@IsString()@MaxLength(200) nextAction?:string;@IsOptional()@IsDateString() nextActionAt?:string;
}
export class UpdateCrmRecordDto{
  @IsOptional()@IsString()@MaxLength(120) title?:string;@IsOptional()@IsEnum(CrmStage) stage?:CrmStage;@IsOptional()@IsInt()@Min(0) estimatedAmount?:number;@IsOptional()@IsBoolean() priority?:boolean;@IsOptional()@IsString()@MaxLength(200) nextAction?:string;@IsOptional()@IsDateString() nextActionAt?:string;
}
export class CrmQueryDto{@IsOptional()@IsEnum(CrmStage) stage?:CrmStage;@IsOptional()@Type(()=>Boolean)@IsBoolean() priority?:boolean;}
export class CreateFollowUpDto{@IsEnum(CrmFollowUpType) type!:CrmFollowUpType;@IsString()@MaxLength(1000) summary!:string;}
