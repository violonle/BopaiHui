import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsDateString, IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export enum ClosedBetaPhaseDto {
  PILOT = 'PILOT',
  EXPANDED = 'EXPANDED',
}

export class CreateClosedBetaCohortDto {
  @IsString() @MaxLength(100) name!: string;
  @IsEnum(ClosedBetaPhaseDto) phase!: ClosedBetaPhaseDto;
  @Type(() => Number) @IsInt() @Min(1) @Max(300) targetSize!: number;
  @IsDateString() startsAt!: string;
  @IsDateString() endsAt!: string;
}

export class AddClosedBetaParticipantsDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(300) @IsString({ each: true }) userIds!: string[];
}

export class CompleteUsabilityTaskDto {
  @Type(() => Number) @IsInt() @Min(1) @Max(86400) durationSeconds!: number;
  @IsOptional() @IsArray() @ArrayMaxSize(10) @IsString({ each: true }) @MaxLength(60, { each: true }) searchTerms?: string[];
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5) explanationRating?: number;
  @IsOptional() @IsString() @MaxLength(100) resultObjectId?: string;
}

export class ConsentClosedBetaDto {
  @IsString() @MaxLength(20) consent!: string;
}
