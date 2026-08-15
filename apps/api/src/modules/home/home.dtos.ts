import { IsEnum, IsOptional } from 'class-validator';

export enum HomeFeedType {
  ALL = 'ALL',
  PEOPLE = 'PEOPLE',
  TOPIC = 'TOPIC',
  COMPANY = 'COMPANY',
  OPPORTUNITY = 'OPPORTUNITY',
}

export class HomeFeedQueryDto {
  @IsOptional()
  @IsEnum(HomeFeedType)
  type: HomeFeedType = HomeFeedType.ALL;
}
