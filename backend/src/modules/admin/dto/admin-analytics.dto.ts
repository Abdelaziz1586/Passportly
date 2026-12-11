import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class AdminAnalyticsQueryDto {
  @ApiPropertyOptional({
    description: 'Lookback window in days for trends and new-user metrics',
    default: 30,
    minimum: 7,
    maximum: 365,
    example: 30,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(7)
  @Max(365)
  days?: number = 30;
}

export class AnalyticsOverviewDto {
  @ApiProperty()
  totalUsers: number;

  @ApiProperty()
  activeUsers: number;

  @ApiProperty()
  suspendedUsers: number;

  @ApiProperty()
  newUsersInWindow: number;

  @ApiProperty()
  totalAirlines: number;

  @ApiProperty()
  activeAirlines: number;

  @ApiProperty()
  totalHotels: number;

  @ApiProperty()
  activeHotels: number;

  @ApiProperty()
  totalFlightBookings: number;

  @ApiProperty()
  confirmedFlightBookings: number;

  @ApiProperty()
  totalHotelBookings: number;

  @ApiProperty()
  confirmedHotelBookings: number;

  @ApiProperty()
  totalItineraries: number;

  @ApiProperty()
  publicItineraries: number;

  @ApiProperty()
  publishedBlogPosts: number;

  @ApiProperty()
  totalReviews: number;

  @ApiProperty()
  pendingReports: number;
}

export class AnalyticsRoleCountDto {
  @ApiProperty()
  role: string;

  @ApiProperty()
  count: number;
}

export class AnalyticsBookingStatusDto {
  @ApiProperty()
  status: string;

  @ApiProperty()
  flightCount: number;

  @ApiProperty()
  hotelCount: number;

  @ApiProperty()
  totalCount: number;
}

export class AnalyticsCurrencyRevenueDto {
  @ApiProperty()
  currency: string;

  @ApiProperty()
  grossRevenue: number;

  @ApiProperty()
  refundedAmount: number;

  @ApiProperty()
  netRevenue: number;

  @ApiProperty()
  succeededPayments: number;

  @ApiProperty()
  succeededRefunds: number;
}

export class AnalyticsDailyTrendDto {
  @ApiProperty({ example: '2026-12-11' })
  date: string;

  @ApiProperty()
  flightBookings: number;

  @ApiProperty()
  hotelBookings: number;

  @ApiProperty()
  newUsers: number;
}

export class AnalyticsTopHotelDto {
  @ApiProperty()
  hotelId: string;

  @ApiProperty()
  hotelName: string;

  @ApiProperty()
  bookingsCount: number;

  @ApiProperty()
  totalRevenue: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  averageRating: number;
}

export class AnalyticsTopAirlineDto {
  @ApiProperty()
  airlineId: string;

  @ApiProperty()
  airlineName: string;

  @ApiProperty()
  iataCode: string;

  @ApiProperty()
  flightsCount: number;

  @ApiProperty()
  bookingsCount: number;
}

export class AdminAnalyticsResponseDto {
  @ApiProperty()
  windowDays: number;

  @ApiProperty()
  generatedAt: string;

  @ApiProperty({ type: AnalyticsOverviewDto })
  overview: AnalyticsOverviewDto;

  @ApiProperty({ type: [AnalyticsRoleCountDto] })
  usersByRole: AnalyticsRoleCountDto[];

  @ApiProperty({ type: [AnalyticsBookingStatusDto] })
  bookingsByStatus: AnalyticsBookingStatusDto[];

  @ApiProperty({ type: [AnalyticsCurrencyRevenueDto] })
  revenueByCurrency: AnalyticsCurrencyRevenueDto[];

  @ApiProperty({ type: [AnalyticsDailyTrendDto] })
  dailyTrends: AnalyticsDailyTrendDto[];

  @ApiProperty({ type: [AnalyticsTopHotelDto] })
  topHotels: AnalyticsTopHotelDto[];

  @ApiProperty({ type: [AnalyticsTopAirlineDto] })
  topAirlines: AnalyticsTopAirlineDto[];
}
