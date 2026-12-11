import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { FavouriteTargetType, Role } from '../../common/enums';
import type { AuthenticatedUser } from '../../common/interfaces/jwt-payload.interface';
import {
  CheckFavouritesQueryDto,
  CreateFavouriteDto,
  FavouriteCheckResponseDto,
  FavouriteItemDto,
  ListFavouritesQueryDto,
  PaginatedFavouritesResponseDto,
  RemoveFavouriteResponseDto,
} from './dto/favourite.dto';
import { FavouritesService } from './favourites.service';

@ApiTags('Favourites')
@ApiCookieAuth()
@Roles(Role.REGISTERED_USER)
@Controller('favourites')
export class FavouritesController {
  constructor(private readonly favouritesService: FavouritesService) {}

  @Get()
  @ApiOperation({
    summary: 'Bonus: List saved favourites for the authenticated traveler',
  })
  @ApiOkResponse({
    description: 'Paginated enriched favourites list',
    type: PaginatedFavouritesResponseDto,
  })
  @ApiForbiddenResponse({ description: 'Registered traveler role required' })
  listMyFavourites(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListFavouritesQueryDto,
  ): Promise<PaginatedFavouritesResponseDto> {
    return this.favouritesService.listMyFavourites(user.userId, query);
  }

  @Get('check')
  @ApiOperation({
    summary: 'Bonus: Check which target IDs are saved in favourites',
  })
  @ApiOkResponse({
    description: 'IDs currently saved by the authenticated traveler',
    type: FavouriteCheckResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid target type or IDs' })
  checkFavourites(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: CheckFavouritesQueryDto,
  ): Promise<FavouriteCheckResponseDto> {
    return this.favouritesService.checkFavourites(user.userId, query);
  }

  @Post()
  @ApiOperation({
    summary:
      'Bonus: Save a hotel, flight, itinerary, or blog post to favourites',
  })
  @ApiCreatedResponse({
    description: 'Item saved to favourites',
    type: FavouriteItemDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid targetType or targetId' })
  @ApiNotFoundResponse({ description: 'Target item not found or unavailable' })
  addFavourite(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateFavouriteDto,
  ): Promise<FavouriteItemDto> {
    return this.favouritesService.addFavourite(user.userId, dto);
  }

  @Delete(':targetType/:targetId')
  @ApiOperation({
    summary: 'Bonus: Remove an item from favourites',
  })
  @ApiParam({ name: 'targetType', enum: FavouriteTargetType })
  @ApiParam({ name: 'targetId', type: String })
  @ApiOkResponse({
    description: 'Item removed from favourites',
    type: RemoveFavouriteResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid targetType or targetId' })
  @ApiNotFoundResponse({ description: 'Favourite not found' })
  removeFavourite(
    @CurrentUser() user: AuthenticatedUser,
    @Param('targetType') targetType: string,
    @Param('targetId') targetId: string,
  ): Promise<RemoveFavouriteResponseDto> {
    return this.favouritesService.removeFavourite(
      user.userId,
      targetType,
      targetId,
    );
  }
}
