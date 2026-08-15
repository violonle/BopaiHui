import { IsEnum, IsString, MinLength } from 'class-validator';
import { SavedItemTypeDto } from '../saved/saved.dtos.js';

export class CreateRecentVisitDto {
  @IsEnum(SavedItemTypeDto)
  targetType!: SavedItemTypeDto;

  @IsString()
  @MinLength(1)
  targetId!: string;
}
