import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { MessageCategory } from '@prisma/client';

export class SendMessageDto {
  @IsString() @MinLength(1) @MaxLength(2000) content!: string;
}

export class CreateDirectConversationDto { @IsString() userId!: string; }

export class UpdateMessagePreferenceDto {
  @IsBoolean() interactions!: boolean;
  @IsBoolean() contacts!: boolean;
  @IsBoolean() opportunities!: boolean;
  @IsBoolean() system!: boolean;
}

export class BulkMessageActionDto {
  @IsOptional() @IsEnum(MessageCategory) category?: MessageCategory;
}
