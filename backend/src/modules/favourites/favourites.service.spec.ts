import { BadRequestException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import {
  FavouriteTargetType,
  ItineraryVisibility,
  PostStatus,
} from '../../common/enums';
import { BlogPost } from '../blog/schemas/blog-post.schema';
import { Airline } from '../flights/schemas/airline.schema';
import { Flight } from '../flights/schemas/flight.schema';
import { Hotel } from '../hotels/schemas/hotel.schema';
import { Itinerary } from '../itineraries/schemas/itinerary.schema';
import { Airport } from '../reference-data/schemas/airport.schema';
import { FavouritesService } from './favourites.service';
import { Favourite } from './schemas/favourite.schema';

describe('FavouritesService (Bonus: Saved Items / Favourites)', () => {
  let service: FavouritesService;

  const makeModel = () => ({
    findById: jest.fn(),
    find: jest.fn(),
    findOneAndUpdate: jest.fn(),
    deleteOne: jest.fn(),
    countDocuments: jest.fn(),
  });

  const favouriteModel = makeModel();
  const hotelModel = makeModel();
  const flightModel = makeModel();
  const airlineModel = makeModel();
  const airportModel = makeModel();
  const itineraryModel = makeModel();
  const blogPostModel = makeModel();

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FavouritesService,
        { provide: getModelToken(Favourite.name), useValue: favouriteModel },
        { provide: getModelToken(Hotel.name), useValue: hotelModel },
        { provide: getModelToken(Flight.name), useValue: flightModel },
        { provide: getModelToken(Airline.name), useValue: airlineModel },
        { provide: getModelToken(Airport.name), useValue: airportModel },
        { provide: getModelToken(Itinerary.name), useValue: itineraryModel },
        { provide: getModelToken(BlogPost.name), useValue: blogPostModel },
      ],
    }).compile();

    service = module.get<FavouritesService>(FavouritesService);
  });

  it('saves an active hotel to favourites and returns an enriched preview', async () => {
    const userId = '507f1f77bcf86cd799439011';
    const hotelId = '507f1f77bcf86cd799439022';
    const favId = new Types.ObjectId('507f1f77bcf86cd799439033');

    hotelModel.findById.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          _id: new Types.ObjectId(hotelId),
          name: 'Nile Grand',
          cityName: 'Cairo',
          countryCode: 'EG',
          starRating: 5,
          isActive: true,
        }),
      }),
    });
    favouriteModel.findOneAndUpdate.mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        _id: favId,
        user: new Types.ObjectId(userId),
        targetType: FavouriteTargetType.HOTEL,
        targetId: new Types.ObjectId(hotelId),
      }),
    });

    const result = await service.addFavourite(userId, {
      targetType: FavouriteTargetType.HOTEL,
      targetId: hotelId,
    });

    expect(result).toEqual({
      id: String(favId),
      targetType: FavouriteTargetType.HOTEL,
      targetId: hotelId,
      title: 'Nile Grand',
      subtitle: 'Cairo, EG',
      badge: '5 ★',
      href: `/hotels/${hotelId}`,
      isAvailable: true,
    });
  });

  it('forbids saving another user private itinerary (returns NotFoundException)', async () => {
    const userId = '507f1f77bcf86cd799439011';
    const itineraryId = '507f1f77bcf86cd799439044';

    itineraryModel.findById.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          _id: new Types.ObjectId(itineraryId),
          title: 'Secret Plan',
          user: new Types.ObjectId('507f1f77bcf86cd799439099'),
          visibility: ItineraryVisibility.PRIVATE,
        }),
      }),
    });

    await expect(
      service.addFavourite(userId, {
        targetType: FavouriteTargetType.ITINERARY,
        targetId: itineraryId,
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('forbids saving another user draft blog post (returns NotFoundException)', async () => {
    const userId = '507f1f77bcf86cd799439011';
    const postId = '507f1f77bcf86cd799439055';

    blogPostModel.findById.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          _id: new Types.ObjectId(postId),
          title: 'Draft Story',
          author: new Types.ObjectId('507f1f77bcf86cd799439099'),
          status: PostStatus.DRAFT,
        }),
      }),
    });

    await expect(
      service.addFavourite(userId, {
        targetType: FavouriteTargetType.BLOG_POST,
        targetId: postId,
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('removes a saved favourite or throws NotFoundException when missing', async () => {
    const userId = '507f1f77bcf86cd799439011';
    const hotelId = '507f1f77bcf86cd799439022';

    favouriteModel.deleteOne.mockResolvedValueOnce({ deletedCount: 1 });
    await expect(
      service.removeFavourite(userId, FavouriteTargetType.HOTEL, hotelId),
    ).resolves.toEqual({ message: 'Removed from favourites' });

    favouriteModel.deleteOne.mockResolvedValueOnce({ deletedCount: 0 });
    await expect(
      service.removeFavourite(userId, FavouriteTargetType.HOTEL, hotelId),
    ).rejects.toThrow(NotFoundException);
  });

  it('rejects unsupported target types on removal', async () => {
    await expect(
      service.removeFavourite(
        '507f1f77bcf86cd799439011',
        'INVALID',
        '507f1f77bcf86cd799439022',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('batch-checks saved IDs for a target type', async () => {
    const userId = '507f1f77bcf86cd799439011';
    const id1 = '507f1f77bcf86cd799439022';
    const id2 = '507f1f77bcf86cd799439033';

    favouriteModel.find.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest
          .fn()
          .mockResolvedValue([{ targetId: new Types.ObjectId(id1) }]),
      }),
    });

    const result = await service.checkFavourites(userId, {
      targetType: FavouriteTargetType.HOTEL,
      targetIds: `${id1},${id2}`,
    });

    expect(result).toEqual({
      targetType: FavouriteTargetType.HOTEL,
      favouritedIds: [id1],
    });
  });
});
