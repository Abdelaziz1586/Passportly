export interface AnalyticsOverview {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  newUsersInWindow: number;
  totalAirlines: number;
  activeAirlines: number;
  totalHotels: number;
  activeHotels: number;
  totalFlightBookings: number;
  confirmedFlightBookings: number;
  totalHotelBookings: number;
  confirmedHotelBookings: number;
  totalItineraries: number;
  publicItineraries: number;
  publishedBlogPosts: number;
  totalReviews: number;
  pendingReports: number;
}

export interface AnalyticsRoleCount {
  role: string;
  count: number;
}

export interface AnalyticsBookingStatus {
  status: string;
  flightCount: number;
  hotelCount: number;
  totalCount: number;
}

export interface AnalyticsCurrencyRevenue {
  currency: string;
  grossRevenue: number;
  refundedAmount: number;
  netRevenue: number;
  succeededPayments: number;
  succeededRefunds: number;
}

export interface AnalyticsDailyTrend {
  date: string;
  flightBookings: number;
  hotelBookings: number;
  newUsers: number;
}

export interface AnalyticsTopHotel {
  hotelId: string;
  hotelName: string;
  bookingsCount: number;
  totalRevenue: number;
  currency: string;
  averageRating: number;
}

export interface AnalyticsTopAirline {
  airlineId: string;
  airlineName: string;
  iataCode: string;
  flightsCount: number;
  bookingsCount: number;
}

export interface AdminAnalyticsResponse {
  windowDays: number;
  generatedAt: string;
  overview: AnalyticsOverview;
  usersByRole: AnalyticsRoleCount[];
  bookingsByStatus: AnalyticsBookingStatus[];
  revenueByCurrency: AnalyticsCurrencyRevenue[];
  dailyTrends: AnalyticsDailyTrend[];
  topHotels: AnalyticsTopHotel[];
  topAirlines: AnalyticsTopAirline[];
}
