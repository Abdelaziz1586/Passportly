import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import {
  FavouriteTargetType,
  ItineraryVisibility,
  PostStatus,
} from '../../common/enums';
import { BlogPost, BlogPostDocument } from '../blog/schemas/blog-post.schema';
import { Airline, AirlineDocument } from '../flights/schemas/airline.schema';
import { Flight, FlightDocument } from '../flights/schemas/flight.schema';
import { Hotel, HotelDocument } from '../hotels/schemas/hotel.schema';
import {
  Itinerary,
  ItineraryDocument,
} from '../itineraries/schemas/itinerary.schema';
import {
  Airport,
  AirportDocument,
} from '../reference-data/schemas/airport.schema';
import {
  CheckFavouritesQueryDto,
  CreateFavouriteDto,
  FavouriteCheckResponseDto,
  FavouriteItemDto,
  ListFavouritesQueryDto,
  PaginatedFavouritesResponseDto,
  RemoveFavouriteResponseDto,
} from './dto/favourite.dto';
import { Favourite, FavouriteDocument } from './schemas/favourite.schema';

type LeanFavourite = {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  targetType: FavouriteTargetType;
  targetId: Types.ObjectId;
  createdAt?: Date;
};

interface TargetPreview {
  title: string;
  subtitle?: string;
  badge?: string;
  href: string;
  isAvailable: boolean;
}

@Injectable()
export class FavouritesService {
  constructor(
    @InjectModel(Favourite.name)
    private readonly favouriteModel: Model<FavouriteDocument>,
    @InjectModel(Hotel.name)
    private readonly hotelModel: Model<HotelDocument>,
    @InjectModel(Flight.name)
    private readonly flightModel: Model<FlightDocument>,
    @InjectModel(Airline.name)
    private readonly airlineModel: Model<AirlineDocument>,
    @InjectModel(Airport.name)
    private readonly airportModel: Model<AirportDocument>,
    @InjectModel(Itinerary.name)
    private readonly itineraryModel: Model<ItineraryDocument>,
    @InjectModel(BlogPost.name)
    private readonly blogPostModel: Model<BlogPostDocument>,
  ) {}

  async addFavourite(
    userId: string,
    dto: CreateFavouriteDto,
  ): Promise<FavouriteItemDto> {
    if (!isValidObjectId(userId) || !isValidObjectId(dto.targetId)) {
      throw new BadRequestException('Invalid user or target ID');
    }

    const preview = await this.verifyAndPreviewTarget(
      userId,
      dto.targetType,
      dto.targetId,
    );

    const userObjectId = new Types.ObjectId(userId);
    const targetObjectId = new Types.ObjectId(dto.targetId);

    const doc = await this.favouriteModel
      .findOneAndUpdate(
        {
          user: userObjectId,
          targetType: dto.targetType,
          targetId: targetObjectId,
        },
        {
          $setOnInsert: {
            user: userObjectId,
            targetType: dto.targetType,
            targetId: targetObjectId,
          },
        },
        { upsert: true, returnDocument: 'after' },
      )
      .lean<LeanFavourite | null>();

    return {
      id: doc ? String(doc._id) : `${dto.targetType}:${dto.targetId}`,
      targetType: dto.targetType,
      targetId: dto.targetId,
      ...preview,
      ...(doc?.createdAt ? { createdAt: doc.createdAt } : {}),
    };
  }

  async removeFavourite(
    userId: string,
    targetType: string,
    targetId: string,
  ): Promise<RemoveFavouriteResponseDto> {
    const normalizedType = targetType.toUpperCase() as FavouriteTargetType;
    if (!Object.values(FavouriteTargetType).includes(normalizedType)) {
      throw new BadRequestException('Unsupported favourite target type');
    }
    if (!isValidObjectId(userId) || !isValidObjectId(targetId)) {
      throw new BadRequestException('Invalid user or target ID');
    }

    const result = await this.favouriteModel.deleteOne({
      user: new Types.ObjectId(userId),
      targetType: normalizedType,
      targetId: new Types.ObjectId(targetId),
    });

    if (!result.deletedCount) {
      throw new NotFoundException('Saved item not found in your favourites');
    }

    return { message: 'Removed from favourites' };
  }

  async checkFavourites(
    userId: string,
    query: CheckFavouritesQueryDto,
  ): Promise<FavouriteCheckResponseDto> {
    if (!isValidObjectId(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    const rawIds = query.targetIds
      .split(',')
      .map((s) => s.trim())
      .filter((s) => isValidObjectId(s))
      .slice(0, 50);

    if (rawIds.length === 0) {
      return { targetType: query.targetType, favouritedIds: [] };
    }

    const docs = await this.favouriteModel
      .find({
        user: new Types.ObjectId(userId),
        targetType: query.targetType,
        targetId: { $in: rawIds.map((id) => new Types.ObjectId(id)) },
      })
      .select('targetId')
      .lean<{ targetId: Types.ObjectId }[]>();

    return {
      targetType: query.targetType,
      favouritedIds: docs.map((d) => String(d.targetId)),
    };
  }

  async listMyFavourites(
    userId: string,
    query: ListFavouritesQueryDto,
  ): Promise<PaginatedFavouritesResponseDto> {
    if (!isValidObjectId(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const filter: Record<string, unknown> = {
      user: new Types.ObjectId(userId),
    };
    if (query.targetType) {
      filter.targetType = query.targetType;
    }

    const [docs, total] = await Promise.all([
      this.favouriteModel
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean<LeanFavourite[]>(),
      this.favouriteModel.countDocuments(filter),
    ]);

    const enriched = await this.enrichFavourites(userId, docs);

    return {
      data: enriched,
      total,
      page,
      limit,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    };
  }

  private async verifyAndPreviewTarget(
    userId: string,
    targetType: FavouriteTargetType,
    targetId: string,
  ): Promise<TargetPreview> {
    if (targetType === FavouriteTargetType.HOTEL) {
      const hotel = await this.hotelModel
        .findById(targetId)
        .select('name cityName countryCode starRating isActive')
        .lean<{
          _id: Types.ObjectId;
          name: string;
          cityName?: string;
          countryCode?: string;
          starRating?: number;
          isActive?: boolean;
        } | null>();
      if (!hotel || hotel.isActive === false) {
        throw new NotFoundException('Hotel not found');
      }
      return {
        title: hotel.name,
        subtitle:
          [hotel.cityName, hotel.countryCode].filter(Boolean).join(', ') ||
          undefined,
        badge: hotel.starRating ? `${hotel.starRating} ★` : undefined,
        href: `/hotels/${targetId}`,
        isAvailable: true,
      };
    }

    if (targetType === FavouriteTargetType.FLIGHT) {
      const flight = await this.flightModel
        .findById(targetId)
        .select('flightNumber airline departureAirport arrivalAirport status')
        .lean<{
          _id: Types.ObjectId;
          flightNumber: string;
          airline: Types.ObjectId;
          departureAirport: Types.ObjectId;
          arrivalAirport: Types.ObjectId;
          status?: string;
        } | null>();
      if (!flight) {
        throw new NotFoundException('Flight not found');
      }
      const [airline, airports] = await Promise.all([
        this.airlineModel
          .findById(flight.airline)
          .select('name iataCode isActive')
          .lean<{
            name: string;
            iataCode: string;
            isActive?: boolean;
          } | null>(),
        this.airportModel
          .find({
            _id: { $in: [flight.departureAirport, flight.arrivalAirport] },
          })
          .select('iataCode')
          .lean<{ _id: Types.ObjectId; iataCode: string }[]>(),
      ]);
      if (!airline || airline.isActive === false) {
        throw new NotFoundException('Flight airline is not active');
      }
      const apMap = new Map(airports.map((a) => [String(a._id), a.iataCode]));
      const route = `${apMap.get(String(flight.departureAirport)) ?? '---'} → ${apMap.get(String(flight.arrivalAirport)) ?? '---'}`;
      return {
        title: `${airline.name} ${flight.flightNumber}`,
        subtitle: route,
        badge: flight.status,
        href: `/flights/${targetId}`,
        isAvailable: true,
      };
    }

    if (targetType === FavouriteTargetType.ITINERARY) {
      const itinerary = await this.itineraryModel
        .findById(targetId)
        .select(
          'title description user visibility days displayCurrency isHidden',
        )
        .lean<{
          _id: Types.ObjectId;
          title: string;
          description?: string;
          user: Types.ObjectId;
          visibility: ItineraryVisibility;
          days?: unknown[];
          displayCurrency?: string;
          isHidden?: boolean;
        } | null>();
      const isOwner = itinerary && String(itinerary.user) === userId;
      if (
        !itinerary ||
        itinerary.isHidden ||
        (itinerary.visibility !== ItineraryVisibility.PUBLIC && !isOwner)
      ) {
        throw new NotFoundException('Itinerary not found');
      }
      const daysCount = Array.isArray(itinerary.days)
        ? itinerary.days.length
        : 0;
      return {
        title: itinerary.title,
        subtitle:
          itinerary.description?.slice(0, 120) ||
          `${daysCount} ${daysCount === 1 ? 'day' : 'days'}`,
        badge: itinerary.displayCurrency,
        href:
          itinerary.visibility === ItineraryVisibility.PUBLIC
            ? `/itineraries/public/${targetId}`
            : `/itineraries/${targetId}`,
        isAvailable: true,
      };
    }

    // BLOG_POST
    const post = await this.blogPostModel
      .findById(targetId)
      .select('title excerpt author status tags isHidden')
      .lean<{
        _id: Types.ObjectId;
        title: string;
        excerpt?: string;
        author: Types.ObjectId;
        status: PostStatus;
        tags?: string[];
        isHidden?: boolean;
      } | null>();
    const isAuthor = post && String(post.author) === userId;
    if (
      !post ||
      post.isHidden ||
      (post.status !== PostStatus.PUBLISHED && !isAuthor)
    ) {
      throw new NotFoundException('Blog post not found');
    }
    return {
      title: post.title,
      subtitle: post.excerpt?.slice(0, 120),
      badge: post.tags?.[0] ? `#${post.tags[0]}` : undefined,
      href:
        post.status === PostStatus.PUBLISHED
          ? `/blog/${targetId}`
          : `/blog/${targetId}/edit`,
      isAvailable: true,
    };
  }

  private async enrichFavourites(
    userId: string,
    docs: LeanFavourite[],
  ): Promise<FavouriteItemDto[]> {
    const hotelIds = docs
      .filter((d) => d.targetType === FavouriteTargetType.HOTEL)
      .map((d) => d.targetId);
    const flightIds = docs
      .filter((d) => d.targetType === FavouriteTargetType.FLIGHT)
      .map((d) => d.targetId);
    const itineraryIds = docs
      .filter((d) => d.targetType === FavouriteTargetType.ITINERARY)
      .map((d) => d.targetId);
    const postIds = docs
      .filter((d) => d.targetType === FavouriteTargetType.BLOG_POST)
      .map((d) => d.targetId);

    interface LeanHotelPreview {
      _id: Types.ObjectId;
      name: string;
      cityName?: string;
      countryCode?: string;
      starRating?: number;
      isActive?: boolean;
    }
    interface LeanFlightPreview {
      _id: Types.ObjectId;
      flightNumber: string;
      airline: Types.ObjectId;
      departureAirport: Types.ObjectId;
      arrivalAirport: Types.ObjectId;
      status?: string;
    }
    interface LeanItineraryPreview {
      _id: Types.ObjectId;
      title: string;
      description?: string;
      user: Types.ObjectId;
      visibility: ItineraryVisibility;
      days?: unknown[];
      displayCurrency?: string;
      isHidden?: boolean;
    }
    interface LeanPostPreview {
      _id: Types.ObjectId;
      title: string;
      excerpt?: string;
      author: Types.ObjectId;
      status: PostStatus;
      tags?: string[];
      isHidden?: boolean;
    }
    interface LeanAirlinePreview {
      _id: Types.ObjectId;
      name: string;
      iataCode: string;
      isActive?: boolean;
    }
    interface LeanAirportPreview {
      _id: Types.ObjectId;
      iataCode: string;
    }

    const [hotels, flights, itineraries, posts] = await Promise.all([
      hotelIds.length
        ? this.hotelModel
            .find({ _id: { $in: hotelIds } })
            .select('name cityName countryCode starRating isActive')
            .lean<LeanHotelPreview[]>()
        : Promise.resolve<LeanHotelPreview[]>([]),
      flightIds.length
        ? this.flightModel
            .find({ _id: { $in: flightIds } })
            .select(
              'flightNumber airline departureAirport arrivalAirport status',
            )
            .lean<LeanFlightPreview[]>()
        : Promise.resolve<LeanFlightPreview[]>([]),
      itineraryIds.length
        ? this.itineraryModel
            .find({ _id: { $in: itineraryIds } })
            .select(
              'title description user visibility days displayCurrency isHidden',
            )
            .lean<LeanItineraryPreview[]>()
        : Promise.resolve<LeanItineraryPreview[]>([]),
      postIds.length
        ? this.blogPostModel
            .find({ _id: { $in: postIds } })
            .select('title excerpt author status tags isHidden')
            .lean<LeanPostPreview[]>()
        : Promise.resolve<LeanPostPreview[]>([]),
    ]);

    const airlineIds = Array.from(
      new Set(flights.map((f) => String(f.airline))),
    ).map((id) => new Types.ObjectId(id));
    const airportIds = Array.from(
      new Set(
        flights.flatMap((f) => [
          String(f.departureAirport),
          String(f.arrivalAirport),
        ]),
      ),
    ).map((id) => new Types.ObjectId(id));

    const [airlines, airports] = await Promise.all([
      airlineIds.length
        ? this.airlineModel
            .find({ _id: { $in: airlineIds } })
            .select('name iataCode isActive')
            .lean<LeanAirlinePreview[]>()
        : Promise.resolve<LeanAirlinePreview[]>([]),
      airportIds.length
        ? this.airportModel
            .find({ _id: { $in: airportIds } })
            .select('iataCode')
            .lean<LeanAirportPreview[]>()
        : Promise.resolve<LeanAirportPreview[]>([]),
    ]);

    const hotelMap = new Map(hotels.map((h) => [String(h._id), h]));
    const flightMap = new Map(flights.map((f) => [String(f._id), f]));
    const airlineMap = new Map(airlines.map((a) => [String(a._id), a]));
    const airportMap = new Map(
      airports.map((a) => [String(a._id), a.iataCode]),
    );
    const itineraryMap = new Map(itineraries.map((i) => [String(i._id), i]));
    const postMap = new Map(posts.map((p) => [String(p._id), p]));

    return docs.map((fav) => {
      const targetId = String(fav.targetId);
      const base = {
        id: String(fav._id),
        targetType: fav.targetType,
        targetId,
        ...(fav.createdAt ? { createdAt: fav.createdAt } : {}),
      };

      if (fav.targetType === FavouriteTargetType.HOTEL) {
        const hotel = hotelMap.get(targetId);
        if (!hotel || hotel.isActive === false) {
          return {
            ...base,
            title: 'Unavailable Hotel',
            subtitle: 'This hotel is no longer active or has been removed.',
            href: '/hotels',
            isAvailable: false,
          };
        }
        return {
          ...base,
          title: hotel.name,
          subtitle:
            [hotel.cityName, hotel.countryCode].filter(Boolean).join(', ') ||
            undefined,
          badge: hotel.starRating ? `${hotel.starRating} ★` : undefined,
          href: `/hotels/${targetId}`,
          isAvailable: true,
        };
      }

      if (fav.targetType === FavouriteTargetType.FLIGHT) {
        const flight = flightMap.get(targetId);
        const airline = flight ? airlineMap.get(String(flight.airline)) : null;
        if (!flight || !airline || airline.isActive === false) {
          return {
            ...base,
            title: 'Unavailable Flight',
            subtitle: 'This flight or airline is no longer available.',
            href: '/flights',
            isAvailable: false,
          };
        }
        const route = `${airportMap.get(String(flight.departureAirport)) ?? '---'} → ${airportMap.get(String(flight.arrivalAirport)) ?? '---'}`;
        return {
          ...base,
          title: `${airline.name} ${flight.flightNumber}`,
          subtitle: route,
          badge: flight.status,
          href: `/flights/${targetId}`,
          isAvailable: true,
        };
      }

      if (fav.targetType === FavouriteTargetType.ITINERARY) {
        const itinerary = itineraryMap.get(targetId);
        const isOwner = itinerary && String(itinerary.user) === userId;
        if (
          !itinerary ||
          itinerary.isHidden ||
          (itinerary.visibility !== ItineraryVisibility.PUBLIC && !isOwner)
        ) {
          return {
            ...base,
            title: 'Unavailable Itinerary',
            subtitle: 'This itinerary is private or has been removed.',
            href: '/itineraries/explore',
            isAvailable: false,
          };
        }
        const daysCount = Array.isArray(itinerary.days)
          ? itinerary.days.length
          : 0;
        return {
          ...base,
          title: itinerary.title,
          subtitle:
            itinerary.description?.slice(0, 120) ||
            `${daysCount} ${daysCount === 1 ? 'day' : 'days'}`,
          badge: itinerary.displayCurrency,
          href:
            itinerary.visibility === ItineraryVisibility.PUBLIC
              ? `/itineraries/public/${targetId}`
              : `/itineraries/${targetId}`,
          isAvailable: true,
        };
      }

      const post = postMap.get(targetId);
      const isAuthor = post && String(post.author) === userId;
      if (
        !post ||
        post.isHidden ||
        (post.status !== PostStatus.PUBLISHED && !isAuthor)
      ) {
        return {
          ...base,
          title: 'Unavailable Story',
          subtitle: 'This blog story is no longer published.',
          href: '/blog',
          isAvailable: false,
        };
      }
      return {
        ...base,
        title: post.title,
        subtitle: post.excerpt?.slice(0, 120),
        badge: post.tags?.[0] ? `#${post.tags[0]}` : undefined,
        href:
          post.status === PostStatus.PUBLISHED
            ? `/blog/${targetId}`
            : `/blog/${targetId}/edit`,
        isAvailable: true,
      };
    });
  }
}
