import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  AccountStatus,
  BookingStatus,
  ItineraryVisibility,
  PaymentStatus,
  PostStatus,
  RefundStatus,
  ReportStatus,
  Role,
} from '../../common/enums';
import { BlogPost, BlogPostDocument } from '../blog/schemas/blog-post.schema';
import { Airline, AirlineDocument } from '../flights/schemas/airline.schema';
import {
  FlightBooking,
  FlightBookingDocument,
} from '../flights/schemas/flight-booking.schema';
import { Flight, FlightDocument } from '../flights/schemas/flight.schema';
import {
  HotelBooking,
  HotelBookingDocument,
} from '../hotels/schemas/hotel-booking.schema';
import { Hotel, HotelDocument } from '../hotels/schemas/hotel.schema';
import { Review, ReviewDocument } from '../hotels/schemas/review.schema';
import {
  Itinerary,
  ItineraryDocument,
} from '../itineraries/schemas/itinerary.schema';
import { Payment, PaymentDocument } from '../payments/schemas/payment.schema';
import { Refund, RefundDocument } from '../payments/schemas/refund.schema';
import { Report, ReportDocument } from '../reports/schemas/report.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import {
  AdminAnalyticsQueryDto,
  AdminAnalyticsResponseDto,
  AnalyticsBookingStatusDto,
  AnalyticsCurrencyRevenueDto,
  AnalyticsDailyTrendDto,
  AnalyticsTopAirlineDto,
  AnalyticsTopHotelDto,
} from './dto/admin-analytics.dto';

interface CountBucket {
  _id: string | null;
  count: number;
}

interface CurrencyAmountBucket {
  _id: string | null;
  totalAmount: number;
  count: number;
}

interface TopHotelBucket {
  _id: Types.ObjectId;
  bookingsCount: number;
  totalRevenue: number;
  currency?: string;
}

interface TopAirlineBucket {
  _id: Types.ObjectId;
  bookingsCount: number;
}

interface AirlineFlightCountBucket {
  _id: Types.ObjectId;
  flightsCount: number;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

@Injectable()
export class AdminAnalyticsService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Airline.name)
    private readonly airlineModel: Model<AirlineDocument>,
    @InjectModel(Hotel.name) private readonly hotelModel: Model<HotelDocument>,
    @InjectModel(Flight.name)
    private readonly flightModel: Model<FlightDocument>,
    @InjectModel(FlightBooking.name)
    private readonly flightBookingModel: Model<FlightBookingDocument>,
    @InjectModel(HotelBooking.name)
    private readonly hotelBookingModel: Model<HotelBookingDocument>,
    @InjectModel(Payment.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(Refund.name)
    private readonly refundModel: Model<RefundDocument>,
    @InjectModel(Itinerary.name)
    private readonly itineraryModel: Model<ItineraryDocument>,
    @InjectModel(BlogPost.name)
    private readonly blogPostModel: Model<BlogPostDocument>,
    @InjectModel(Review.name)
    private readonly reviewModel: Model<ReviewDocument>,
    @InjectModel(Report.name)
    private readonly reportModel: Model<ReportDocument>,
  ) {}

  async getAnalytics(
    query: AdminAnalyticsQueryDto,
  ): Promise<AdminAnalyticsResponseDto> {
    const windowDays = query.days ?? 30;
    const now = new Date();
    const startDate = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() - (windowDays - 1),
      ),
    );

    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      newUsersInWindow,
      totalAirlines,
      activeAirlines,
      totalHotels,
      activeHotels,
      totalFlightBookings,
      confirmedFlightBookings,
      totalHotelBookings,
      confirmedHotelBookings,
      totalItineraries,
      publicItineraries,
      publishedBlogPosts,
      totalReviews,
      pendingReports,
      usersByRoleRaw,
      flightStatusesRaw,
      hotelStatusesRaw,
      paymentsByCurrencyRaw,
      refundsByCurrencyRaw,
      flightTrendsRaw,
      hotelTrendsRaw,
      userTrendsRaw,
      topHotelsRaw,
      topAirlinesRaw,
      airlineFlightsRaw,
    ] = await Promise.all([
      this.userModel.countDocuments({}),
      this.userModel.countDocuments({ status: AccountStatus.ACTIVE }),
      this.userModel.countDocuments({ status: AccountStatus.SUSPENDED }),
      this.userModel.countDocuments({ createdAt: { $gte: startDate } }),
      this.airlineModel.countDocuments({}),
      this.airlineModel.countDocuments({ isActive: true }),
      this.hotelModel.countDocuments({}),
      this.hotelModel.countDocuments({ isActive: true }),
      this.flightBookingModel.countDocuments({}),
      this.flightBookingModel.countDocuments({
        status: BookingStatus.CONFIRMED,
      }),
      this.hotelBookingModel.countDocuments({}),
      this.hotelBookingModel.countDocuments({
        status: BookingStatus.CONFIRMED,
      }),
      this.itineraryModel.countDocuments({}),
      this.itineraryModel.countDocuments({
        visibility: ItineraryVisibility.PUBLIC,
        isHidden: { $ne: true },
      }),
      this.blogPostModel.countDocuments({
        status: PostStatus.PUBLISHED,
        isHidden: { $ne: true },
      }),
      this.reviewModel.countDocuments({ isHidden: { $ne: true } }),
      this.reportModel.countDocuments({ status: ReportStatus.PENDING }),
      this.userModel.aggregate<CountBucket>([
        { $group: { _id: '$role', count: { $sum: 1 } } },
      ]),
      this.flightBookingModel.aggregate<CountBucket>([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      this.hotelBookingModel.aggregate<CountBucket>([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      this.paymentModel.aggregate<CurrencyAmountBucket>([
        {
          $match: {
            status: {
              $in: [
                PaymentStatus.SUCCEEDED,
                PaymentStatus.REFUNDED,
                PaymentStatus.PARTIALLY_REFUNDED,
              ],
            },
          },
        },
        {
          $group: {
            _id: '$currency',
            totalAmount: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
      this.refundModel.aggregate<CurrencyAmountBucket>([
        { $match: { status: RefundStatus.SUCCEEDED } },
        {
          $group: {
            _id: '$currency',
            totalAmount: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
      this.flightBookingModel.aggregate<CountBucket>([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      this.hotelBookingModel.aggregate<CountBucket>([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      this.userModel.aggregate<CountBucket>([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      this.hotelBookingModel.aggregate<TopHotelBucket>([
        {
          $match: {
            status: {
              $in: [
                BookingStatus.CONFIRMED,
                BookingStatus.COMPLETED,
                BookingStatus.PENDING_PAYMENT,
              ],
            },
          },
        },
        {
          $group: {
            _id: '$hotel',
            bookingsCount: { $sum: 1 },
            totalRevenue: { $sum: { $ifNull: ['$totalPrice', 0] } },
            currency: { $first: '$currency' },
          },
        },
        { $sort: { bookingsCount: -1, totalRevenue: -1 } },
        { $limit: 5 },
      ]),
      this.flightBookingModel.aggregate<TopAirlineBucket>([
        { $unwind: '$legs' },
        {
          $lookup: {
            from: 'flights',
            localField: 'legs.flight',
            foreignField: '_id',
            as: 'flightDoc',
          },
        },
        { $unwind: '$flightDoc' },
        {
          $group: {
            _id: '$flightDoc.airline',
            bookingsCount: { $sum: 1 },
          },
        },
        { $sort: { bookingsCount: -1 } },
        { $limit: 5 },
      ]),
      this.flightModel.aggregate<AirlineFlightCountBucket>([
        { $group: { _id: '$airline', flightsCount: { $sum: 1 } } },
      ]),
    ]);

    const roleMap = new Map<string, number>();
    for (const bucket of usersByRoleRaw) {
      if (bucket._id) roleMap.set(bucket._id, bucket.count);
    }
    const usersByRole = Object.values(Role).map((role) => ({
      role,
      count: roleMap.get(role) ?? 0,
    }));

    const flightStatusMap = new Map<string, number>();
    for (const b of flightStatusesRaw) {
      if (b._id) flightStatusMap.set(b._id, b.count);
    }
    const hotelStatusMap = new Map<string, number>();
    for (const b of hotelStatusesRaw) {
      if (b._id) hotelStatusMap.set(b._id, b.count);
    }
    const bookingsByStatus: AnalyticsBookingStatusDto[] = Object.values(
      BookingStatus,
    ).map((status) => {
      const flightCount = flightStatusMap.get(status) ?? 0;
      const hotelCount = hotelStatusMap.get(status) ?? 0;
      return {
        status,
        flightCount,
        hotelCount,
        totalCount: flightCount + hotelCount,
      };
    });

    const currencyMap = new Map<string, AnalyticsCurrencyRevenueDto>();
    for (const p of paymentsByCurrencyRaw) {
      const code = (p._id || 'USD').toUpperCase();
      currencyMap.set(code, {
        currency: code,
        grossRevenue: roundMoney(p.totalAmount),
        refundedAmount: 0,
        netRevenue: roundMoney(p.totalAmount),
        succeededPayments: p.count,
        succeededRefunds: 0,
      });
    }
    for (const r of refundsByCurrencyRaw) {
      const code = (r._id || 'USD').toUpperCase();
      const existing = currencyMap.get(code) ?? {
        currency: code,
        grossRevenue: 0,
        refundedAmount: 0,
        netRevenue: 0,
        succeededPayments: 0,
        succeededRefunds: 0,
      };
      existing.refundedAmount = roundMoney(r.totalAmount);
      existing.succeededRefunds = r.count;
      existing.netRevenue = roundMoney(
        Math.max(0, existing.grossRevenue - existing.refundedAmount),
      );
      currencyMap.set(code, existing);
    }
    const revenueByCurrency = Array.from(currencyMap.values()).sort(
      (a, b) => b.netRevenue - a.netRevenue,
    );

    const flightTrendMap = new Map<string, number>();
    for (const b of flightTrendsRaw) {
      if (b._id) flightTrendMap.set(b._id, b.count);
    }
    const hotelTrendMap = new Map<string, number>();
    for (const b of hotelTrendsRaw) {
      if (b._id) hotelTrendMap.set(b._id, b.count);
    }
    const userTrendMap = new Map<string, number>();
    for (const b of userTrendsRaw) {
      if (b._id) userTrendMap.set(b._id, b.count);
    }

    const dailyTrends: AnalyticsDailyTrendDto[] = [];
    for (let i = 0; i < windowDays; i += 1) {
      const day = new Date(startDate.getTime() + i * 86_400_000);
      const isoDay = day.toISOString().slice(0, 10);
      dailyTrends.push({
        date: isoDay,
        flightBookings: flightTrendMap.get(isoDay) ?? 0,
        hotelBookings: hotelTrendMap.get(isoDay) ?? 0,
        newUsers: userTrendMap.get(isoDay) ?? 0,
      });
    }

    const hotelIds = topHotelsRaw.map((item) => item._id).filter(Boolean);
    const hotelDocs = hotelIds.length
      ? await this.hotelModel
          .find({ _id: { $in: hotelIds } })
          .select('name averageRating')
          .lean<
            { _id: Types.ObjectId; name: string; averageRating?: number }[]
          >()
      : [];
    const hotelLookup = new Map(hotelDocs.map((doc) => [String(doc._id), doc]));
    const topHotels: AnalyticsTopHotelDto[] = topHotelsRaw.map((item) => {
      const meta = hotelLookup.get(String(item._id));
      return {
        hotelId: String(item._id),
        hotelName: meta?.name ?? 'Unknown Hotel',
        bookingsCount: item.bookingsCount,
        totalRevenue: roundMoney(item.totalRevenue),
        currency: (item.currency || 'USD').toUpperCase(),
        averageRating: roundMoney(meta?.averageRating ?? 0),
      };
    });

    const flightCountByAirline = new Map(
      airlineFlightsRaw.map((item) => [String(item._id), item.flightsCount]),
    );
    const airlineIds = topAirlinesRaw.map((item) => item._id).filter(Boolean);
    const airlineDocs = airlineIds.length
      ? await this.airlineModel
          .find({ _id: { $in: airlineIds } })
          .select('name iataCode')
          .lean<{ _id: Types.ObjectId; name: string; iataCode: string }[]>()
      : [];
    const airlineLookup = new Map(
      airlineDocs.map((doc) => [String(doc._id), doc]),
    );
    const topAirlines: AnalyticsTopAirlineDto[] = topAirlinesRaw.map((item) => {
      const id = String(item._id);
      const meta = airlineLookup.get(id);
      return {
        airlineId: id,
        airlineName: meta?.name ?? 'Unknown Airline',
        iataCode: meta?.iataCode ?? '--',
        flightsCount: flightCountByAirline.get(id) ?? 0,
        bookingsCount: item.bookingsCount,
      };
    });

    return {
      windowDays,
      generatedAt: now.toISOString(),
      overview: {
        totalUsers,
        activeUsers,
        suspendedUsers,
        newUsersInWindow,
        totalAirlines,
        activeAirlines,
        totalHotels,
        activeHotels,
        totalFlightBookings,
        confirmedFlightBookings,
        totalHotelBookings,
        confirmedHotelBookings,
        totalItineraries,
        publicItineraries,
        publishedBlogPosts,
        totalReviews,
        pendingReports,
      },
      usersByRole,
      bookingsByStatus,
      revenueByCurrency,
      dailyTrends,
      topHotels,
      topAirlines,
    };
  }
}
