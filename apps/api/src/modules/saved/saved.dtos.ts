import { IsEnum, IsString, MinLength } from 'class-validator';

export enum SavedItemTypeDto {
  PERSON = 'PERSON',
  COMPANY = 'COMPANY',
  OPPORTUNITY = 'OPPORTUNITY',
}

export class CreateSavedItemDto {
  @IsEnum(SavedItemTypeDto)
  targetType!: SavedItemTypeDto;

  @IsString()
  @MinLength(1)
  targetId!: string;
}
