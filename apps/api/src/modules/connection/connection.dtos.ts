import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateConnectionDto {
  @IsString() @MinLength(5) @MaxLength(200) reason!: string;
  @IsOptional() @IsString() @MaxLength(300) introduction?: string;
  @IsOptional() @IsString() opportunityId?: string;
}

export enum ConnectionScope {
  ALL = 'ALL',
  SENT = 'SENT',
  RECEIVED = 'RECEIVED',
}

export class ConnectionQueryDto {
  @IsOptional() @IsEnum(ConnectionScope) scope: ConnectionScope = ConnectionScope.ALL;
}
