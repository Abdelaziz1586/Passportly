import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import { BookingStatus, Role } from '../../common/enums';
import { BlogPost } from '../blog/schemas/blog-post.schema';
import { Airline } from '../flights/schemas/airline.schema';
import { FlightBooking } from '../flights/schemas/flight-booking.schema';
import { Flight } from '../flights/schemas/flight.schema';
import { HotelBooking } from '../hotels/schemas/hotel-booking.schema';
import { Hotel } from '../hotels/schemas/hotel.schema';
import { Review } from '../hotels/schemas/review.schema';
import { Itinerary } from '../itineraries/schemas/itinerary.schema';
import { Payment } from '../payments/schemas/payment.schema';
import { Refund } from '../payments/schemas/refund.schema';
import { Report } from '../reports/schemas/report.schema';
import { User } from '../users/schemas/user.schema';
import { AdminAnalyticsService } from './admin-analytics.service';

describe('AdminAnalyticsService (Bonus: Administrator Analytics)', () => {
  let service: AdminAnalyticsService;

  const makeModel = () => ({
    countDocuments: jest.fn().mockResolvedValue(0),
    aggregate: jest.fn().mockResolvedValue([]),
    find: jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([]),
      }),
    }),
  });

  const userModel = makeModel();
  const airlineModel = makeModel();
  const hotelModel = makeModel();
  const flightModel = makeModel();
  const flightBookingModel = makeModel();
  const hotelBookingModel = makeModel();
  const paymentModel = makeModel();
  const refundModel = makeModel();
  const itineraryModel = makeModel();
  const blogPostModel = makeModel();
  const reviewModel = makeModel();
  const reportModel = makeModel();

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminAnalyticsService,
        { provide: getModelToken(User.name), useValue: userModel },
        { provide: getModelToken(Airline.name), useValue: airlineModel },
        { provide: getModelToken(Hotel.name), useValue: hotelModel },
        { provide: getModelToken(Flight.name), useValue: flightModel },
        {
          provide: getModelToken(FlightBooking.name),
          useValue: flightBookingModel,
        },
        {
          provide: getModelToken(HotelBooking.name),
          useValue: hotelBookingModel,
        },
        { provide: getModelToken(Payment.name), useValue: paymentModel },
        { provide: getModelToken(Refund.name), useValue: refundModel },
        { provide: getModelToken(Itinerary.name), useValue: itineraryModel },
        { provide: getModelToken(BlogPost.name), useValue: blogPostModel },
        { provide: getModelToken(Review.name), useValue: reviewModel },
        { provide: getModelToken(Report.name), useValue: reportModel },
      ],
    }).compile();

    service = module.get<AdminAnalyticsService>(AdminAnalyticsService);
  });

  it('aggregates platform KPIs, net currency revenue, daily trends, and top providers', async () => {
    const hotelId = new Types.ObjectId('507f1f77bcf86cd799439011');
    const airlineId = new Types.ObjectId('507f1f77bcf86cd799439022');
    const todayIso = new Date().toISOString().slice(0, 10);

    userModel.countDocuments
      .mockResolvedValueOnce(12)
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(4);
    airlineModel.countDocuments
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(2);
    hotelModel.countDocuments.mockResolvedValueOnce(5).mockResolvedValueOnce(4);
    flightBookingModel.countDocuments
      .mockResolvedValueOnce(8)
      .mockResolvedValueOnce(5);
    hotelBookingModel.countDocuments
      .mockResolvedValueOnce(6)
      .mockResolvedValueOnce(4);
    itineraryModel.countDocuments
      .mockResolvedValueOnce(9)
      .mockResolvedValueOnce(3);
    blogPostModel.countDocuments.mockResolvedValueOnce(7);
    reviewModel.countDocuments.mockResolvedValueOnce(11);
    reportModel.countDocuments.mockResolvedValueOnce(2);

    userModel.aggregate
      .mockResolvedValueOnce([
        { _id: Role.REGISTERED_USER, count: 9 },
        { _id: Role.ADMIN, count: 1 },
      ])
      .mockResolvedValueOnce([{ _id: todayIso, count: 2 }]);

    flightBookingModel.aggregate
      .mockResolvedValueOnce([
        { _id: BookingStatus.CONFIRMED, count: 5 },
        { _id: BookingStatus.CANCELLED, count: 3 },
      ])
      .mockResolvedValueOnce([{ _id: todayIso, count: 3 }])
      .mockResolvedValueOnce([{ _id: airlineId, bookingsCount: 5 }]);

    hotelBookingModel.aggregate
      .mockResolvedValueOnce([{ _id: BookingStatus.CONFIRMED, count: 4 }])
      .mockResolvedValueOnce([{ _id: todayIso, count: 1 }])
      .mockResolvedValueOnce([
        {
          _id: hotelId,
          bookingsCount: 4,
          totalRevenue: 1200,
          currency: 'usd',
        },
      ]);

    paymentModel.aggregate.mockResolvedValueOnce([
      { _id: 'USD', totalAmount: 2500.5, count: 7 },
    ]);
    refundModel.aggregate.mockResolvedValueOnce([
      { _id: 'USD', totalAmount: 300.25, count: 1 },
    ]);
    flightModel.aggregate.mockResolvedValueOnce([
      { _id: airlineId, flightsCount: 14 },
    ]);

    hotelModel.find.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest
          .fn()
          .mockResolvedValue([
            { _id: hotelId, name: 'Nile Grand', averageRating: 4.8 },
          ]),
      }),
    });
    airlineModel.find.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest
          .fn()
          .mockResolvedValue([
            { _id: airlineId, name: 'Cairo Air', iataCode: 'CA' },
          ]),
      }),
    });

    const result = await service.getAnalytics({ days: 7 });

    expect(result.windowDays).toBe(7);
    expect(result.dailyTrends).toHaveLength(7);
    expect(result.overview.totalUsers).toBe(12);
    expect(result.overview.confirmedFlightBookings).toBe(5);
    expect(result.overview.pendingReports).toBe(2);
    expect(result.revenueByCurrency).toEqual([
      {
        currency: 'USD',
        grossRevenue: 2500.5,
        refundedAmount: 300.25,
        netRevenue: 2200.25,
        succeededPayments: 7,
        succeededRefunds: 1,
      },
    ]);
    expect(result.topHotels).toEqual([
      {
        hotelId: String(hotelId),
        hotelName: 'Nile Grand',
        bookingsCount: 4,
        totalRevenue: 1200,
        currency: 'USD',
        averageRating: 4.8,
      },
    ]);
    expect(result.topAirlines).toEqual([
      {
        airlineId: String(airlineId),
        airlineName: 'Cairo Air',
        iataCode: 'CA',
        flightsCount: 14,
        bookingsCount: 5,
      },
    ]);
    const todayPoint = result.dailyTrends.find((d) => d.date === todayIso);
    expect(todayPoint).toEqual({
      date: todayIso,
      flightBookings: 3,
      hotelBookings: 1,
      newUsers: 2,
    });
  });
});
