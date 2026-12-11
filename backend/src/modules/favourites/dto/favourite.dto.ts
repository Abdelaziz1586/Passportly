import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { FavouriteTargetType } from '../../../common/enums';

export class CreateFavouriteDto {
  @ApiProperty({
    enum: FavouriteTargetType,
    example: FavouriteTargetType.HOTEL,
  })
  @IsEnum(FavouriteTargetType)
  targetType: FavouriteTargetType;

  @ApiProperty({ example: '673c1f2a9c4b2d001f8a1234' })
  @IsMongoId()
  targetId: string;
}

export class ListFavouritesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: FavouriteTargetType,
    description: 'Optional filter by saved item category',
  })
  @IsOptional()
  @IsEnum(FavouriteTargetType)
  targetType?: FavouriteTargetType;
}

export class CheckFavouritesQueryDto {
  @ApiProperty({
    enum: FavouriteTargetType,
    example: FavouriteTargetType.HOTEL,
  })
  @IsEnum(FavouriteTargetType)
  targetType: FavouriteTargetType;

  @ApiProperty({
    description: 'Comma-separated list of target MongoDB ObjectIds (max 50)',
    example: '673c1f2a9c4b2d001f8a1234,673c1f2a9c4b2d001f8a5678',
  })
  @IsString()
  @IsNotEmpty()
  targetIds: string;
}

export class FavouriteItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: FavouriteTargetType })
  targetType: FavouriteTargetType;

  @ApiProperty()
  targetId: string;

  @ApiProperty()
  title: string;

  @ApiPropertyOptional()
  subtitle?: string;

  @ApiPropertyOptional()
  badge?: string;

  @ApiProperty()
  href: string;

  @ApiProperty()
  isAvailable: boolean;

  @ApiPropertyOptional()
  createdAt?: Date;
}

export class PaginatedFavouritesResponseDto {
  @ApiProperty({ type: [FavouriteItemDto] })
  data: FavouriteItemDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  totalPages: number;
}

export class FavouriteCheckResponseDto {
  @ApiProperty({ enum: FavouriteTargetType })
  targetType: FavouriteTargetType;

  @ApiProperty({ type: [String] })
  favouritedIds: string[];
}

export class RemoveFavouriteResponseDto {
  @ApiProperty({ example: 'Removed from favourites' })
  message: string;
}
