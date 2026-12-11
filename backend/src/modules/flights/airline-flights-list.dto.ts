import { ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { IsEnum, IsString, ValidateIf } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { FlightStatus } from '../../common/enums';

export class AirlineFlightsQuery extends PickType(PaginationQueryDto, [
  'page',
  'limit',
]) {
  @ApiPropertyOptional({ enum: FlightStatus })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsEnum(FlightStatus)
  status?: FlightStatus;

  @ApiPropertyOptional({
    description: 'Filter by flight number prefix or code',
  })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsString()
  search?: string;
}
