import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import * as bcrypt from 'bcryptjs';
import { parse } from 'csv-parse/sync';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import { Model, Types } from 'mongoose';
import * as path from 'path';
import Stripe from 'stripe';
import { AppModule } from '../app.module';
import {
  AccountStatus,
  BookingStatus,
  BookingType,
  BudgetCategory,
  CabinClass,
  FlightStatus,
  ItineraryVisibility,
  NotificationType,
  PassengerType,
  PaymentPurpose,
  PaymentStatus,
  PostStatus,
  ProviderType,
  RefundStatus,
  ReportStatus,
  ReportTargetType,
  Role,
  TransportMode,
  TripType,
} from '../common/enums';
import { MediaItem } from '../common/schemas/media-item.schema';
import {
  AuditLog,
  AuditLogDocument,
} from '../modules/audit-logs/schemas/audit-log.schema';
import {
  UserSession,
  UserSessionDocument,
} from '../modules/auth/schemas/user-session.schema';
import {
  BlogPost,
  BlogPostDocument,
} from '../modules/blog/schemas/blog-post.schema';
import {
  Comment,
  CommentDocument,
} from '../modules/blog/schemas/comment.schema';
import { Like, LikeDocument } from '../modules/blog/schemas/like.schema';
import { Tag, TagDocument } from '../modules/blog/schemas/tag.schema';
import {
  Airline,
  AirlineDocument,
} from '../modules/flights/schemas/airline.schema';
import {
  CabinInventory,
  CabinInventoryDocument,
} from '../modules/flights/schemas/cabin-inventory.schema';
import {
  FlightBooking,
  FlightBookingDocument,
} from '../modules/flights/schemas/flight-booking.schema';
import {
  Flight,
  FlightDocument,
} from '../modules/flights/schemas/flight.schema';
import {
  HotelBooking,
  HotelBookingDocument,
} from '../modules/hotels/schemas/hotel-booking.schema';
import { Hotel, HotelDocument } from '../modules/hotels/schemas/hotel.schema';
import {
  Review,
  ReviewDocument,
} from '../modules/hotels/schemas/review.schema';
import {
  RoomAvailability,
  RoomAvailabilityDocument,
} from '../modules/hotels/schemas/room-availability.schema';
import { Room, RoomDocument } from '../modules/hotels/schemas/room.schema';
import {
  Activity,
  ActivityDocument,
} from '../modules/itineraries/schemas/activity.schema';
import {
  BudgetEntry,
  BudgetEntryDocument,
} from '../modules/itineraries/schemas/budget-entry.schema';
import {
  ExchangeRate,
  ExchangeRateDocument,
} from '../modules/itineraries/schemas/exchange-rate.schema';
import {
  Itinerary,
  ItineraryDocument,
} from '../modules/itineraries/schemas/itinerary.schema';
import {
  TransportCost,
  TransportCostDocument,
} from '../modules/itineraries/schemas/transport-cost.schema';
import {
  Notification,
  NotificationDocument,
} from '../modules/notifications/schemas/notification.schema';
import {
  Payment,
  PaymentDocument,
} from '../modules/payments/schemas/payment.schema';
import {
  Refund,
  RefundDocument,
} from '../modules/payments/schemas/refund.schema';
import {
  Airport,
  AirportDocument,
} from '../modules/reference-data/schemas/airport.schema';
import {
  Attraction,
  AttractionDocument,
} from '../modules/reference-data/schemas/attraction.schema';
import {
  City,
  CityDocument,
} from '../modules/reference-data/schemas/city.schema';
import {
  Country,
  CountryDocument,
} from '../modules/reference-data/schemas/country.schema';
import {
  Report,
  ReportDocument,
} from '../modules/reports/schemas/report.schema';
import {
  ModeratorAssignment,
  ModeratorAssignmentDocument,
} from '../modules/users/schemas/moderator-assignment.schema';
import { User, UserDocument } from '../modules/users/schemas/user.schema';

const logger = new Logger('EvaluationSeed');

const EVAL_PASSWORD = 'EvalPass123!';
const CURRENCY = 'EGP';

// Minimal valid 1x1 PNG and JPEG buffers for real uploaded media & test files
const VALID_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
const VALID_JPG_BUFFER = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==',
  'base64',
);

function parseEvalDateArg(): Date {
  const arg = process.argv.find((a) => a.startsWith('--date='));
  const raw = arg ? arg.slice('--date='.length).trim() : '';
  if (raw && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return new Date(`${raw}T00:00:00.000Z`);
  }
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

function addDays(baseUtcMidnight: Date, days: number): Date {
  const d = new Date(baseUtcMidnight.getTime());
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function formatYmd(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function utcDateTime(
  baseUtcMidnight: Date,
  dayOffset: number,
  hourUtc: number,
  minuteUtc = 0,
): Date {
  const d = addDays(baseUtcMidnight, dayOffset);
  d.setUTCHours(hourUtc, minuteUtc, 0, 0);
  return d;
}

function writeUploadImage(
  uploadDir: string,
  subDir: string | undefined,
  format: 'png' | 'jpg' = 'png',
): MediaItem {
  const ext = format === 'jpg' ? '.jpg' : '.png';
  const mimeType = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const buf = format === 'jpg' ? VALID_JPG_BUFFER : VALID_PNG_BUFFER;
  const filename = `${randomUUID()}${ext}`;
  const targetDir = subDir ? path.join(uploadDir, subDir) : uploadDir;
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, filename), buf);
  return {
    url: subDir ? `/uploads/${subDir}/${filename}` : `/uploads/${filename}`,
    filename,
    mimeType,
    sizeBytes: buf.length,
    uploadedAt: new Date(),
  };
}

function generateTestMediaPack(): string {
  const outDir = path.resolve(__dirname, '../../data/eval-test-files');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'valid.jpg'), VALID_JPG_BUFFER);
  fs.writeFileSync(path.join(outDir, 'valid.png'), VALID_PNG_BUFFER);
  fs.writeFileSync(path.join(outDir, 'airline-logo.png'), VALID_PNG_BUFFER);
  for (let i = 1; i <= 6; i += 1) {
    fs.writeFileSync(
      path.join(outDir, `image-${i}.${i % 2 === 0 ? 'jpg' : 'png'}`),
      i % 2 === 0 ? VALID_JPG_BUFFER : VALID_PNG_BUFFER,
    );
  }
  fs.writeFileSync(
    path.join(outDir, 'doc.pdf'),
    Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n', 'utf-8'),
  );
  // > 5 MB invalid size test file
  const bigJpg = Buffer.concat([
    VALID_JPG_BUFFER.subarray(0, VALID_JPG_BUFFER.length - 2),
    Buffer.alloc(5 * 1024 * 1024 + 65536, 0),
    Buffer.from([0xff, 0xd9]),
  ]);
  fs.writeFileSync(path.join(outDir, 'big.jpg'), bigJpg);
  return outDir;
}

function readCsvIfExists(filePath: string): Record<string, string>[] {
  if (!fs.existsSync(filePath)) return [];
  return parse<Record<string, string>>(fs.readFileSync(filePath, 'utf-8'), {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });
}

function pickField(
  row: Record<string, string>,
  candidates: string[],
): string | undefined {
  for (const key of candidates) {
    const match = Object.keys(row).find(
      (k) => k.toLowerCase() === key.toLowerCase(),
    );
    if (match && row[match] !== '') return row[match];
  }
  return undefined;
}

async function createConfirmedStripePayment(
  stripe: Stripe,
  amountEgp: number,
  description: string,
  metadata: Record<string, string>,
): Promise<Stripe.PaymentIntent> {
  return stripe.paymentIntents.create({
    amount: Math.round(amountEgp * 100),
    currency: 'egp',
    payment_method: 'pm_card_visa',
    confirm: true,
    automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
    description,
    metadata,
  });
}

async function createCancelledStripePayment(
  stripe: Stripe,
  amountEgp: number,
  description: string,
  metadata: Record<string, string>,
): Promise<Stripe.PaymentIntent> {
  const pi = await stripe.paymentIntents.create({
    amount: Math.round(amountEgp * 100),
    currency: 'egp',
    automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
    description,
    metadata,
  });
  return stripe.paymentIntents.cancel(pi.id);
}

export async function runEvaluationSeed(evalDate: Date): Promise<void> {
  logger.log(
    `Starting Evaluation Pack seed for D = ${formatYmd(evalDate)} (currency: ${CURRENCY})`,
  );

  const app = await NestFactory.createApplicationContext(AppModule);
  try {
    const configService = app.get(ConfigService);
    const stripeKey = configService.get<string>('stripe.secretKey', '');
    if (!stripeKey) {
      throw new Error(
        'STRIPE_SECRET_KEY must be configured in .env to create real Stripe test payments.',
      );
    }
    const stripe = new Stripe(stripeKey);
    const uploadDir = path.resolve(
      configService.get<string>('uploads.dir', 'uploads'),
    );

    const userModel = app.get<Model<UserDocument>>(getModelToken(User.name));
    const sessionModel = app.get<Model<UserSessionDocument>>(
      getModelToken(UserSession.name),
    );
    const assignmentModel = app.get<Model<ModeratorAssignmentDocument>>(
      getModelToken(ModeratorAssignment.name),
    );
    const countryModel = app.get<Model<CountryDocument>>(
      getModelToken(Country.name),
    );
    const cityModel = app.get<Model<CityDocument>>(getModelToken(City.name));
    const airportModel = app.get<Model<AirportDocument>>(
      getModelToken(Airport.name),
    );
    const attractionModel = app.get<Model<AttractionDocument>>(
      getModelToken(Attraction.name),
    );
    const airlineModel = app.get<Model<AirlineDocument>>(
      getModelToken(Airline.name),
    );
    const flightModel = app.get<Model<FlightDocument>>(
      getModelToken(Flight.name),
    );
    const cabinModel = app.get<Model<CabinInventoryDocument>>(
      getModelToken(CabinInventory.name),
    );
    const flightBookingModel = app.get<Model<FlightBookingDocument>>(
      getModelToken(FlightBooking.name),
    );
    const hotelModel = app.get<Model<HotelDocument>>(getModelToken(Hotel.name));
    const roomModel = app.get<Model<RoomDocument>>(getModelToken(Room.name));
    const availabilityModel = app.get<Model<RoomAvailabilityDocument>>(
      getModelToken(RoomAvailability.name),
    );
    const hotelBookingModel = app.get<Model<HotelBookingDocument>>(
      getModelToken(HotelBooking.name),
    );
    const reviewModel = app.get<Model<ReviewDocument>>(
      getModelToken(Review.name),
    );
    const paymentModel = app.get<Model<PaymentDocument>>(
      getModelToken(Payment.name),
    );
    const refundModel = app.get<Model<RefundDocument>>(
      getModelToken(Refund.name),
    );
    const itineraryModel = app.get<Model<ItineraryDocument>>(
      getModelToken(Itinerary.name),
    );
    const activityModel = app.get<Model<ActivityDocument>>(
      getModelToken(Activity.name),
    );
    const budgetModel = app.get<Model<BudgetEntryDocument>>(
      getModelToken(BudgetEntry.name),
    );
    const transportModel = app.get<Model<TransportCostDocument>>(
      getModelToken(TransportCost.name),
    );
    const exchangeRateModel = app.get<Model<ExchangeRateDocument>>(
      getModelToken(ExchangeRate.name),
    );
    const blogPostModel = app.get<Model<BlogPostDocument>>(
      getModelToken(BlogPost.name),
    );
    const commentModel = app.get<Model<CommentDocument>>(
      getModelToken(Comment.name),
    );
    const likeModel = app.get<Model<LikeDocument>>(getModelToken(Like.name));
    const tagModel = app.get<Model<TagDocument>>(getModelToken(Tag.name));
    const reportModel = app.get<Model<ReportDocument>>(
      getModelToken(Report.name),
    );
    const auditLogModel = app.get<Model<AuditLogDocument>>(
      getModelToken(AuditLog.name),
    );
    const notificationModel = app.get<Model<NotificationDocument>>(
      getModelToken(Notification.name),
    );

    // -----------------------------------------------------------------------
    // 1. CLEAR ALL SANDBOX / TEST DATA (KEEP ONLY ADMIN + REFERENCE DATA)
    // -----------------------------------------------------------------------
    logger.log('Clearing operational collections and non-admin accounts...');
    await Promise.all([
      sessionModel.deleteMany({}),
      assignmentModel.deleteMany({}),
      flightBookingModel.deleteMany({}),
      cabinModel.deleteMany({}),
      flightModel.deleteMany({}),
      airlineModel.deleteMany({}),
      reviewModel.deleteMany({}),
      hotelBookingModel.deleteMany({}),
      availabilityModel.deleteMany({}),
      roomModel.deleteMany({}),
      hotelModel.deleteMany({}),
      refundModel.deleteMany({}),
      paymentModel.deleteMany({}),
      activityModel.deleteMany({}),
      budgetModel.deleteMany({}),
      transportModel.deleteMany({}),
      itineraryModel.deleteMany({}),
      exchangeRateModel.deleteMany({}),
      commentModel.deleteMany({}),
      likeModel.deleteMany({}),
      blogPostModel.deleteMany({}),
      tagModel.deleteMany({}),
      reportModel.deleteMany({}),
      auditLogModel.deleteMany({}),
      notificationModel.deleteMany({}),
    ]);

    // Also clear optional collections (favourites, flight_changes) if present
    const db = userModel.db;
    for (const extraCol of ['favourites', 'flight_changes']) {
      try {
        await db.collection(extraCol).deleteMany({});
      } catch {
        // Collection may not exist yet
      }
    }

    const adminEmail = configService
      .get<string>('seedAdmin.email', 'admin@travelplatform.local')
      .toLowerCase();
    const adminPassword = configService.get<string>(
      'seedAdmin.password',
      'ChangeMe123!',
    );

    // Remove all users except the seeded admin
    await userModel.deleteMany({ email: { $ne: adminEmail } });

    let adminUser = await userModel.findOne({ email: adminEmail });
    if (!adminUser) {
      const adminHash = await bcrypt.hash(adminPassword, 12);
      adminUser = await userModel.create({
        email: adminEmail,
        passwordHash: adminHash,
        firstName: 'Platform',
        lastName: 'Administrator',
        role: Role.ADMIN,
        status: AccountStatus.ACTIVE,
        isEmailVerified: true,
        preferredCurrency: CURRENCY,
      });
      logger.log(`Seeded A1 admin account: ${adminEmail}`);
    } else {
      adminUser.role = Role.ADMIN;
      adminUser.status = AccountStatus.ACTIVE;
      adminUser.preferredCurrency = CURRENCY;
      await adminUser.save();
      logger.log(`Preserved existing A1 admin account: ${adminEmail}`);
    }

    // -----------------------------------------------------------------------
    // 2. ENSURE REFERENCE DATA (REF)
    // -----------------------------------------------------------------------
    const refDir = path.resolve(__dirname, '../../data/reference');
    const existingCountryCount = await countryModel.countDocuments();
    if (existingCountryCount === 0) {
      for (const row of readCsvIfExists(path.join(refDir, 'Countries.csv'))) {
        const code = pickField(row, ['code', 'country_code', 'iso2']);
        const name = pickField(row, ['name', 'country_name', 'country']);
        const currencyCode = pickField(row, ['currency_code', 'currency']);
        if (!code || !name || !currencyCode) continue;
        await countryModel.updateOne(
          { code: code.toUpperCase() },
          {
            $set: {
              externalId: pickField(row, ['id', 'country_id']),
              code: code.toUpperCase(),
              name,
              currencyCode: currencyCode.toUpperCase(),
            },
          },
          { upsert: true },
        );
      }
    }

    const egyptCountry = await countryModel.findOne({ code: 'EG' }).lean();
    if (!egyptCountry) {
      throw new Error('Reference country EG missing; run npm run seed first.');
    }

    let cairoCity = await cityModel
      .findOne({ countryCode: 'EG', name: /^cairo$/i })
      .lean();
    if (!cairoCity) {
      cairoCity = (
        await cityModel.create({
          externalId: 'cairo',
          name: 'Cairo',
          country: egyptCountry._id,
          countryCode: 'EG',
          timezone: 'Africa/Cairo',
        })
      ).toObject();
    }

    let luxorCity = await cityModel
      .findOne({ countryCode: 'EG', name: /^luxor$/i })
      .lean();
    if (!luxorCity) {
      logger.warn(
        'Luxor city was not found in official reference collection; inserting official Luxor (EG) record for Seed List compatibility.',
      );
      luxorCity = (
        await cityModel.create({
          externalId: 'luxor',
          name: 'Luxor',
          country: egyptCountry._id,
          countryCode: 'EG',
          timezone: 'Africa/Cairo',
        })
      ).toObject();
    }

    let caiAirport = await airportModel.findOne({ iataCode: 'CAI' }).lean();
    if (!caiAirport) {
      caiAirport = (
        await airportModel.create({
          externalId: 'CAI',
          iataCode: 'CAI',
          name: 'Cairo International Airport',
          city: cairoCity._id,
          cityName: cairoCity.name,
          country: egyptCountry._id,
          countryCode: 'EG',
          timezone: 'Africa/Cairo',
        })
      ).toObject();
    }

    let lxrAirport = await airportModel.findOne({ iataCode: 'LXR' }).lean();
    if (!lxrAirport) {
      logger.warn(
        'LXR airport was not found in official reference collection; inserting Luxor International Airport (LXR, Africa/Cairo) for Seed List compatibility.',
      );
      lxrAirport = (
        await airportModel.create({
          externalId: 'LXR',
          iataCode: 'LXR',
          name: 'Luxor International Airport',
          city: luxorCity._id,
          cityName: luxorCity.name,
          country: egyptCountry._id,
          countryCode: 'EG',
          timezone: 'Africa/Cairo',
        })
      ).toObject();
    }

    const dxbAirport = await airportModel.findOne({ iataCode: 'DXB' }).lean();
    const lhrAirport = await airportModel.findOne({ iataCode: 'LHR' }).lean();
    const cdgAirport = await airportModel.findOne({ iataCode: 'CDG' }).lean();
    const hndAirport = await airportModel.findOne({ iataCode: 'HND' }).lean();
    const fraAirport = await airportModel.findOne({ iataCode: 'FRA' }).lean();

    if (
      !dxbAirport ||
      !lhrAirport ||
      !cdgAirport ||
      !hndAirport ||
      !fraAirport
    ) {
      throw new Error(
        'Required reference airports (DXB, LHR, CDG, HND, FRA) missing; run npm run seed first.',
      );
    }

    const cairoAttraction = await attractionModel
      .findOne({ city: cairoCity._id })
      .lean();

    // -----------------------------------------------------------------------
    // 3. GENERATE TEST MEDIA PACK (IMG) + UPLOAD ASSETS
    // -----------------------------------------------------------------------
    const testFilesDir = generateTestMediaPack();
    const al1Logo = writeUploadImage(uploadDir, 'airlines', 'png');
    const h1Images = [
      writeUploadImage(uploadDir, 'hotels', 'jpg'),
      writeUploadImage(uploadDir, 'hotels', 'png'),
      writeUploadImage(uploadDir, 'hotels', 'jpg'),
    ];
    const i2Img = writeUploadImage(uploadDir, 'itineraries', 'jpg');
    const p1Img = writeUploadImage(uploadDir, 'blog-posts', 'png');
    const p2Imgs = [
      writeUploadImage(uploadDir, 'blog-posts', 'jpg'),
      writeUploadImage(uploadDir, 'blog-posts', 'png'),
    ];

    // -----------------------------------------------------------------------
    // 4. SEED ACCOUNTS (U1-U7, M1-M5, S1)
    // -----------------------------------------------------------------------
    const evalHash = await bcrypt.hash(EVAL_PASSWORD, 10);
    const now = new Date();

    const makeUser = async (spec: {
      email: string;
      firstName: string;
      lastName: string;
      role?: Role;
      status?: AccountStatus;
      failedLoginAttempts?: number;
      lockoutUntil?: Date | null;
      suspendedAt?: Date;
      suspendedReason?: string;
    }) =>
      userModel.create({
        email: spec.email.toLowerCase(),
        passwordHash: evalHash,
        firstName: spec.firstName,
        lastName: spec.lastName,
        phone: '+201001234567',
        nationality: 'EG',
        preferredCurrency: CURRENCY,
        role: spec.role ?? Role.REGISTERED_USER,
        status: spec.status ?? AccountStatus.ACTIVE,
        isEmailVerified: true,
        emailNotificationsEnabled: true,
        failedLoginAttempts: spec.failedLoginAttempts ?? 0,
        lockoutUntil: spec.lockoutUntil ?? null,
        suspendedAt: spec.suspendedAt,
        suspendedReason: spec.suspendedReason,
      });

    // U1 uses hello@abdelazizmohamed.me per user request so notifications arrive there
    const u1 = await makeUser({
      email: 'hello@abdelazizmohamed.me',
      firstName: 'Abdelaziz',
      lastName: 'Mohamed',
    });
    const u2 = await makeUser({
      email: 'u2.traveler@passportly.test',
      firstName: 'Nadia',
      lastName: 'Hassan',
    });
    await makeUser({
      email: 'u3.suspended@passportly.test',
      firstName: 'Kareem',
      lastName: 'Sami',
      status: AccountStatus.SUSPENDED,
      suspendedAt: addDays(now, -2),
      suspendedReason: 'Policy violation (seeded suspended account)',
    });
    await makeUser({
      email: 'u4.locked@passportly.test',
      firstName: 'Omar',
      lastName: 'Tarek',
      failedLoginAttempts: 5,
      lockoutUntil: new Date(now.getTime() + 15 * 60 * 1000),
    });
    const u5 = await makeUser({
      email: 'u5.disposable@passportly.test',
      firstName: 'Salma',
      lastName: 'Youssef',
    });
    const u6 = await makeUser({
      email: 'u6.suspendable@passportly.test',
      firstName: 'Hossam',
      lastName: 'Adel',
    });
    const u7 = await makeUser({
      email: 'u7.resettable@passportly.test',
      firstName: 'Mona',
      lastName: 'Khaled',
    });

    const m1 = await makeUser({
      email: 'm1.airline@passportly.test',
      firstName: 'Tamer',
      lastName: 'NileAir',
      role: Role.AIRLINE_MODERATOR,
    });
    const m2 = await makeUser({
      email: 'm2.airline@passportly.test',
      firstName: 'Rami',
      lastName: 'RedSeaAir',
      role: Role.AIRLINE_MODERATOR,
    });
    const m3 = await makeUser({
      email: 'm3.hotel@passportly.test',
      firstName: 'Dina',
      lastName: 'GrandCairo',
      role: Role.HOTEL_MODERATOR,
    });
    const m4 = await makeUser({
      email: 'm4.hotel@passportly.test',
      firstName: 'Yasser',
      lastName: 'OasisHotel',
      role: Role.HOTEL_MODERATOR,
    });
    const m5 = await makeUser({
      email: 'm5.airline@passportly.test',
      firstName: 'Sherif',
      lastName: 'DeltaAir',
      role: Role.AIRLINE_MODERATOR,
    });

    // S1: Inactive U2 session (>30 min old)
    const s1Jti = randomUUID();
    const s1Created = new Date(now.getTime() - 40 * 60 * 1000);
    await sessionModel.collection.insertOne({
      user: u2._id,
      jti: s1Jti,
      expiresAt: new Date(now.getTime() - 10 * 60 * 1000),
      revokedAt: null,
      userAgent: 'Evaluation-Inactive-Session',
      ipAddress: '127.0.0.1',
      createdAt: s1Created,
      updatedAt: s1Created,
    });

    // -----------------------------------------------------------------------
    // 5. SEED AIRLINES (AL1, AL2, AL4) & MODERATOR ASSIGNMENTS
    // -----------------------------------------------------------------------
    const al1Policy = {
      baggagePolicy: {
        carryOnBagsIncluded: 1,
        carryOnMaxWeightKg: 7,
        checkedBagsIncluded: 1,
        checkedBagMaxWeightKg: 23,
        extraBagFee: 200,
        maxExtraBagsPerPassenger: 2,
        overweightFeePerKg: 50,
        currency: CURRENCY,
        notes: '1 free checked bag (23 kg). Extra bags 200 EGP (max 2).',
      },
      cancellationPolicy: {
        allowCancellation: true,
        tiers: [
          { daysBeforeDeparture: 7, refundPercentage: 100 },
          { daysBeforeDeparture: 3, refundPercentage: 50 },
          { daysBeforeDeparture: 1, refundPercentage: 20 },
        ],
        freeCancellationHoursBeforeDeparture: 168,
        cancellationFeePercentage: 50,
        fixedCancellationFee: 0,
        refundPercentageAfterCutoff: 0,
        currency: CURRENCY,
        termsText: '7+ days: 100%, 3+ days: 50%, 1+ day: 20%, <24h: 0%.',
      },
    };

    const al1 = await airlineModel.create({
      name: 'Nile Wings Airlines',
      iataCode: 'NW',
      icaoCode: 'NWA',
      logoUrl: al1Logo.url,
      description: 'Primary Egyptian domestic and international carrier.',
      country: egyptCountry._id,
      contactEmail: 'support@nilewings.test',
      isActive: true,
      ...al1Policy,
    });
    const al2 = await airlineModel.create({
      name: 'Red Sea Airways',
      iataCode: 'RS',
      icaoCode: 'RSA',
      description: 'Regional partner airline connecting Egypt and the Gulf.',
      country: egyptCountry._id,
      contactEmail: 'support@redseaair.test',
      isActive: true,
      ...al1Policy,
    });
    const al4 = await airlineModel.create({
      name: 'Delta Sky Charter',
      iataCode: 'DS',
      icaoCode: 'DSC',
      description: 'Charter carrier used for provider deactivation testing.',
      country: egyptCountry._id,
      contactEmail: 'support@deltasky.test',
      isActive: true,
      ...al1Policy,
    });

    await assignmentModel.create([
      {
        moderator: m1._id,
        providerType: ProviderType.AIRLINE,
        airline: al1._id,
        assignedBy: adminUser._id,
      },
      {
        moderator: m2._id,
        providerType: ProviderType.AIRLINE,
        airline: al2._id,
        assignedBy: adminUser._id,
      },
      {
        moderator: m5._id,
        providerType: ProviderType.AIRLINE,
        airline: al4._id,
        assignedBy: adminUser._id,
      },
    ]);

    // -----------------------------------------------------------------------
    // 6. SEED FLIGHTS (F1-F11 + BON-CHG) & CABINS
    // -----------------------------------------------------------------------
    const createFlightWithCabins = async (params: {
      airline: Types.ObjectId;
      flightNumber: string;
      from: { _id: Types.ObjectId };
      to: { _id: Types.ObjectId };
      dep: Date;
      durationMin: number;
      status?: FlightStatus;
      ecoSeats?: number;
      ecoAvail?: number;
      ecoHeld?: number;
      ecoPrice?: number;
      bizSeats?: number;
      bizPrice?: number;
    }) => {
      const arr = new Date(params.dep.getTime() + params.durationMin * 60000);
      const flight = await flightModel.create({
        airline: params.airline,
        flightNumber: params.flightNumber,
        departureAirport: params.from._id,
        arrivalAirport: params.to._id,
        departureTime: params.dep,
        arrivalTime: arr,
        durationMinutes: params.durationMin,
        localDepartureDate: formatYmd(params.dep),
        aircraftType: 'Airbus A320',
        status: params.status ?? FlightStatus.SCHEDULED,
        baseCurrency: CURRENCY,
        stopsCount: 0,
      });
      const ecoTotal = params.ecoSeats ?? 30;
      const ecoCabin = await cabinModel.create({
        flight: flight._id,
        cabinClass: CabinClass.ECONOMY,
        totalSeats: ecoTotal,
        availableSeats: params.ecoAvail ?? ecoTotal,
        heldSeats: params.ecoHeld ?? 0,
        basePrice: params.ecoPrice ?? 1000,
        currency: CURRENCY,
        checkedBagsIncludedOverride: 1,
        checkedBagMaxWeightKgOverride: 23,
        isActive: true,
      });
      const bizTotal = params.bizSeats ?? 10;
      const bizCabin = await cabinModel.create({
        flight: flight._id,
        cabinClass: CabinClass.BUSINESS,
        totalSeats: bizTotal,
        availableSeats: bizTotal,
        heldSeats: 0,
        basePrice: params.bizPrice ?? 2000,
        currency: CURRENCY,
        checkedBagsIncludedOverride: 2,
        checkedBagMaxWeightKgOverride: 32,
        isActive: true,
      });
      return { flight, ecoCabin, bizCabin };
    };

    // F1: AL1, CAI -> LXR, D+5, Eco 1000, Biz 2000, >=10 free Eco seats
    const f1 = await createFlightWithCabins({
      airline: al1._id,
      flightNumber: 'NW101',
      from: caiAirport,
      to: lxrAirport,
      dep: utcDateTime(evalDate, 5, 8, 0),
      durationMin: 70,
      ecoSeats: 30,
      ecoAvail: 25,
      ecoPrice: 1000,
      bizPrice: 2000,
    });
    // BON-CHG: Alternative AL1 flight on CAI -> LXR (D+6) for flight-change bonus
    await createFlightWithCabins({
      airline: al1._id,
      flightNumber: 'NW101B',
      from: caiAirport,
      to: lxrAirport,
      dep: utcDateTime(evalDate, 6, 10, 0),
      durationMin: 70,
      ecoSeats: 30,
      ecoAvail: 25,
      ecoPrice: 1200,
      bizPrice: 2200,
    });
    // F2: AL1, LXR -> CAI, D+9
    await createFlightWithCabins({
      airline: al1._id,
      flightNumber: 'NW102',
      from: lxrAirport,
      to: caiAirport,
      dep: utcDateTime(evalDate, 9, 15, 0),
      durationMin: 70,
      ecoSeats: 30,
      ecoAvail: 25,
      ecoPrice: 1000,
      bizPrice: 2000,
    });
    // F3: AL1, CAI -> DXB, D+6, exactly 1 Economy seat available
    await createFlightWithCabins({
      airline: al1._id,
      flightNumber: 'NW303',
      from: caiAirport,
      to: dxbAirport,
      dep: utcDateTime(evalDate, 6, 9, 0),
      durationMin: 210,
      ecoSeats: 20,
      ecoAvail: 1,
      ecoPrice: 1500,
      bizPrice: 3000,
    });
    // F4: AL1, CAI -> LHR, D+5 (FB1 U1 + FB3 U2 confirmed)
    const f4 = await createFlightWithCabins({
      airline: al1._id,
      flightNumber: 'NW404',
      from: caiAirport,
      to: lhrAirport,
      dep: utcDateTime(evalDate, 5, 11, 0),
      durationMin: 300,
      ecoSeats: 30,
      ecoAvail: 28,
      ecoPrice: 1000,
      bizPrice: 2000,
    });
    // F5: AL1, CAI -> CDG, D+10 (FB5 U2 confirmed + HOLD-F5 pending hold)
    const f5 = await createFlightWithCabins({
      airline: al1._id,
      flightNumber: 'NW505',
      from: caiAirport,
      to: cdgAirport,
      dep: utcDateTime(evalDate, 10, 13, 0),
      durationMin: 285,
      ecoSeats: 30,
      ecoAvail: 28,
      ecoHeld: 1,
      ecoPrice: 1400,
      bizPrice: 2800,
    });
    // F6: AL1, CAI -> LXR, D-5 (Departed)
    const f6 = await createFlightWithCabins({
      airline: al1._id,
      flightNumber: 'NW606',
      from: caiAirport,
      to: lxrAirport,
      dep: utcDateTime(evalDate, -5, 7, 30),
      durationMin: 70,
      status: FlightStatus.DEPARTED,
      ecoSeats: 30,
      ecoAvail: 10,
      ecoPrice: 1000,
      bizPrice: 2000,
    });
    // F7: AL1, CAI (Africa/Cairo) -> HND (Asia/Tokyo), D+12 (different IANA zones)
    const f7 = await createFlightWithCabins({
      airline: al1._id,
      flightNumber: 'NW707',
      from: caiAirport,
      to: hndAirport,
      dep: utcDateTime(evalDate, 12, 20, 0),
      durationMin: 720,
      ecoSeats: 30,
      ecoAvail: 25,
      ecoPrice: 3500,
      bizPrice: 7000,
    });
    // F8: AL2, CAI -> DXB, D+7 (other airline's flight)
    await createFlightWithCabins({
      airline: al2._id,
      flightNumber: 'RS808',
      from: caiAirport,
      to: dxbAirport,
      dep: utcDateTime(evalDate, 7, 14, 0),
      durationMin: 210,
      ecoSeats: 30,
      ecoAvail: 25,
      ecoPrice: 1600,
      bizPrice: 3200,
    });
    // F9: AL4, CAI -> FRA, D+8 (deactivation flight, FB4 U6 confirmed)
    const f9 = await createFlightWithCabins({
      airline: al4._id,
      flightNumber: 'DS909',
      from: caiAirport,
      to: fraAirport,
      dep: utcDateTime(evalDate, 8, 10, 0),
      durationMin: 260,
      ecoSeats: 30,
      ecoAvail: 29,
      ecoPrice: 1800,
      bizPrice: 3600,
    });
    // F10 & F11: AL2, DXB -> CAI on D+5, CAI -> DXB on D+8 (ITN-S02)
    await createFlightWithCabins({
      airline: al2._id,
      flightNumber: 'RS1010',
      from: dxbAirport,
      to: caiAirport,
      dep: utcDateTime(evalDate, 5, 6, 0),
      durationMin: 225,
      ecoSeats: 30,
      ecoAvail: 25,
      ecoPrice: 1500,
      bizPrice: 3000,
    });
    await createFlightWithCabins({
      airline: al2._id,
      flightNumber: 'RS1011',
      from: caiAirport,
      to: dxbAirport,
      dep: utcDateTime(evalDate, 8, 18, 0),
      durationMin: 210,
      ecoSeats: 30,
      ecoAvail: 25,
      ecoPrice: 1500,
      bizPrice: 3000,
    });

    // -----------------------------------------------------------------------
    // 7. SEED FLIGHT BOOKINGS (FB1-FB7 + HOLD-F5) WITH REAL STRIPE PAYMENTS
    // -----------------------------------------------------------------------
    logger.log(
      'Creating flight bookings with real Stripe test PaymentIntents...',
    );

    const createPaidFlightBooking = async (params: {
      ref: string;
      user: UserDocument;
      flightObj: { flight: FlightDocument; ecoCabin: CabinInventoryDocument };
      amount: number;
      status?: BookingStatus;
      firstName: string;
      lastName: string;
      seat?: string;
    }) => {
      const booking = await flightBookingModel.create({
        bookingReference: params.ref,
        user: params.user._id,
        tripType: TripType.ONE_WAY,
        legs: [
          {
            flight: params.flightObj.flight._id,
            cabin: params.flightObj.ecoCabin._id,
            cabinClass: CabinClass.ECONOMY,
            departureTime: params.flightObj.flight.departureTime,
            arrivalTime: params.flightObj.flight.arrivalTime,
            unitPrice: params.amount,
            seatNumbers: params.seat ? [params.seat] : [],
          },
        ],
        passengers: [
          {
            firstName: params.firstName,
            lastName: params.lastName,
            type: PassengerType.ADULT,
            dateOfBirth: new Date('1995-05-15T00:00:00.000Z'),
            passportNumber: `EG${params.ref}`,
            passportExpiry: new Date('2030-12-31T00:00:00.000Z'),
            nationality: 'EG',
            extraBaggageCount: 0,
            extraBaggageFee: 0,
            seatAssignments: params.seat ? [params.seat] : [],
            eTicketNumber: `ET-${params.ref}-01`,
          },
        ],
        passengerCounts: {
          adults: 1,
          children: 0,
          infants: 0,
          totalSeatsRequired: 1,
        },
        baseFareTotal: params.amount,
        extraBaggageTotal: 0,
        taxesAndFees: 0,
        totalPrice: params.amount,
        currency: CURRENCY,
        status: params.status ?? BookingStatus.CONFIRMED,
        policyAcceptedAt: now,
        policyAcceptedBy: params.user._id,
        policySnapshot: al1Policy,
        confirmedAt: now,
      });

      const pi = await createConfirmedStripePayment(
        stripe,
        params.amount,
        `Passportly flight booking ${params.ref}`,
        {
          bookingType: BookingType.FLIGHT,
          bookingId: String(booking._id),
          userId: String(params.user._id),
        },
      );
      const payment = await paymentModel.create({
        user: params.user._id,
        bookingType: BookingType.FLIGHT,
        flightBooking: booking._id,
        purpose: PaymentPurpose.BOOKING,
        amount: params.amount,
        currency: CURRENCY,
        provider: 'stripe',
        stripePaymentIntentId: pi.id,
        status: PaymentStatus.SUCCEEDED,
        policyAcceptedAt: now,
        paidAt: now,
      });
      booking.payment = payment._id;
      await booking.save();
      return { booking, payment, pi };
    };

    // FB1: U1 protected confirmed booking on F4 (never cancel)
    const fb1 = await createPaidFlightBooking({
      ref: 'EVALFB01',
      user: u1,
      flightObj: f4,
      amount: 1000,
      firstName: 'Abdelaziz',
      lastName: 'Mohamed',
      seat: '7A',
    });

    // FB2: U1 cancelled booking + REAL Stripe refund (satisfies STR!)
    const fb2 = await createPaidFlightBooking({
      ref: 'EVALFB02',
      user: u1,
      flightObj: f1,
      amount: 1000,
      status: BookingStatus.CANCELLED,
      firstName: 'Abdelaziz',
      lastName: 'Mohamed',
    });
    const fb2StripeRefund = await stripe.refunds.create({
      payment_intent: fb2.pi.id,
      amount: 1000 * 100,
      reason: 'requested_by_customer',
    });
    await refundModel.create({
      payment: fb2.payment._id,
      user: u1._id,
      bookingType: BookingType.FLIGHT,
      bookingId: fb2.booking._id,
      amount: 1000,
      currency: CURRENCY,
      stripeRefundId: fb2StripeRefund.id,
      status: RefundStatus.SUCCEEDED,
      reason: 'Seeded earlier refund for Stripe dashboard evidence (STR)',
      policyCalculationNotes: '100% refund tier applied',
      processedAt: now,
      attempts: 1,
    });
    fb2.payment.status = PaymentStatus.REFUNDED;
    await fb2.payment.save();
    fb2.booking.cancelledAt = now;
    fb2.booking.cancellationReason = 'Seeded historical cancellation';
    fb2.booking.refundAmount = 1000;
    await fb2.booking.save();

    // FB3: U2 fallback confirmed booking on F4 (1000 EGP; D+5 -> 50% refund = 500 EGP)
    await createPaidFlightBooking({
      ref: 'EVALFB03',
      user: u2,
      flightObj: f4,
      amount: 1000,
      firstName: 'Nadia',
      lastName: 'Hassan',
      seat: '7B',
    });

    // FB4: U6 confirmed booking on F9 (AL4 deactivation flight)
    await createPaidFlightBooking({
      ref: 'EVALFB04',
      user: u6,
      flightObj: f9,
      amount: 1800,
      firstName: 'Hossam',
      lastName: 'Adel',
    });

    // FB5: U2 confirmed booking on F5 (flight to cancel in FLT-S08)
    await createPaidFlightBooking({
      ref: 'EVALFB05',
      user: u2,
      flightObj: f5,
      amount: 1400,
      firstName: 'Nadia',
      lastName: 'Hassan',
    });

    // FB6: U1 past booking on departed flight F6
    await flightBookingModel.create({
      bookingReference: 'EVALFB06',
      user: u1._id,
      tripType: TripType.ONE_WAY,
      legs: [
        {
          flight: f6.flight._id,
          cabin: f6.ecoCabin._id,
          cabinClass: CabinClass.ECONOMY,
          departureTime: f6.flight.departureTime,
          arrivalTime: f6.flight.arrivalTime,
          unitPrice: 1000,
          seatNumbers: ['8A'],
        },
      ],
      passengers: [
        {
          firstName: 'Abdelaziz',
          lastName: 'Mohamed',
          type: PassengerType.ADULT,
          extraBaggageCount: 0,
          extraBaggageFee: 0,
          seatAssignments: ['8A'],
          eTicketNumber: 'ET-EVALFB06-01',
        },
      ],
      passengerCounts: {
        adults: 1,
        children: 0,
        infants: 0,
        totalSeatsRequired: 1,
      },
      baseFareTotal: 1000,
      extraBaggageTotal: 0,
      taxesAndFees: 0,
      totalPrice: 1000,
      currency: CURRENCY,
      status: BookingStatus.COMPLETED,
      policyAcceptedAt: addDays(evalDate, -10),
      policyAcceptedBy: u1._id,
      policySnapshot: al1Policy,
      confirmedAt: addDays(evalDate, -10),
    });

    // FB7: U2 expired booking (>10 min hold, EXPIRED, cancelled Stripe PI)
    const fb7ExpiredAt = new Date(now.getTime() - 25 * 60 * 1000);
    const fb7 = await flightBookingModel.create({
      bookingReference: 'EVALFB07',
      user: u2._id,
      tripType: TripType.ONE_WAY,
      legs: [
        {
          flight: f1.flight._id,
          cabin: f1.ecoCabin._id,
          cabinClass: CabinClass.ECONOMY,
          departureTime: f1.flight.departureTime,
          arrivalTime: f1.flight.arrivalTime,
          unitPrice: 1000,
          seatNumbers: [],
        },
      ],
      passengers: [
        {
          firstName: 'Nadia',
          lastName: 'Hassan',
          type: PassengerType.ADULT,
          extraBaggageCount: 0,
          extraBaggageFee: 0,
          seatAssignments: [],
        },
      ],
      passengerCounts: {
        adults: 1,
        children: 0,
        infants: 0,
        totalSeatsRequired: 1,
      },
      baseFareTotal: 1000,
      extraBaggageTotal: 0,
      taxesAndFees: 0,
      totalPrice: 1000,
      currency: CURRENCY,
      status: BookingStatus.EXPIRED,
      holdExpiresAt: fb7ExpiredAt,
      policyAcceptedAt: new Date(fb7ExpiredAt.getTime() - 10 * 60 * 1000),
      policyAcceptedBy: u2._id,
      policySnapshot: al1Policy,
    });
    const fb7CancelledPi = await createCancelledStripePayment(
      stripe,
      1000,
      'Passportly expired flight booking EVALFB07',
      { bookingType: BookingType.FLIGHT, bookingId: String(fb7._id) },
    );
    const fb7Payment = await paymentModel.create({
      user: u2._id,
      bookingType: BookingType.FLIGHT,
      flightBooking: fb7._id,
      purpose: PaymentPurpose.BOOKING,
      amount: 1000,
      currency: CURRENCY,
      provider: 'stripe',
      stripePaymentIntentId: fb7CancelledPi.id,
      status: PaymentStatus.EXPIRED,
      policyAcceptedAt: new Date(fb7ExpiredAt.getTime() - 10 * 60 * 1000),
      holdExpiresAt: fb7ExpiredAt,
    });
    fb7.payment = fb7Payment._id;
    await fb7.save();

    // HOLD-F5: Active 10-min PENDING_PAYMENT hold on F5 (re-creatable via eval:live-prep)
    await flightBookingModel.create({
      bookingReference: 'EVALHLDF5',
      user: u1._id,
      tripType: TripType.ONE_WAY,
      legs: [
        {
          flight: f5.flight._id,
          cabin: f5.ecoCabin._id,
          cabinClass: CabinClass.ECONOMY,
          departureTime: f5.flight.departureTime,
          arrivalTime: f5.flight.arrivalTime,
          unitPrice: 1400,
          seatNumbers: [],
        },
      ],
      passengers: [
        {
          firstName: 'Abdelaziz',
          lastName: 'Mohamed',
          type: PassengerType.ADULT,
          extraBaggageCount: 0,
          extraBaggageFee: 0,
          seatAssignments: [],
        },
      ],
      passengerCounts: {
        adults: 1,
        children: 0,
        infants: 0,
        totalSeatsRequired: 1,
      },
      baseFareTotal: 1400,
      extraBaggageTotal: 0,
      taxesAndFees: 0,
      totalPrice: 1400,
      currency: CURRENCY,
      status: BookingStatus.PENDING_PAYMENT,
      holdExpiresAt: new Date(now.getTime() + 10 * 60 * 1000),
      policyAcceptedAt: now,
      policyAcceptedBy: u1._id,
      policySnapshot: al1Policy,
    });

    // -----------------------------------------------------------------------
    // 8. SEED HOTELS (H1, H2, H4), ROOMS (R1-R8), AVAILABILITY, BOOKINGS & RV1
    // -----------------------------------------------------------------------
    logger.log(
      'Creating hotels, rooms, availability (D+1..D+30), bookings & reviews...',
    );

    const h1Policies = {
      cancellationTiers: [
        { daysBeforeCheckIn: 7, refundPercentage: 100 },
        { daysBeforeCheckIn: 3, refundPercentage: 50 },
        { daysBeforeCheckIn: 1, refundPercentage: 20 },
      ],
      checkInTime: '14:00',
      checkOutTime: '12:00',
      allowCancellation: true,
      freeCancellationDaysBeforeCheckIn: 7,
      cancellationFeePercentage: 50,
      noShowFeePercentage: 100,
      childrenAllowed: true,
      petsAllowed: false,
      smokingAllowed: false,
      termsText: '7+ days: 100%, 3+ days: 50%, 1+ day: 20%, <24h: 0%.',
    };

    const h1 = await hotelModel.create({
      name: 'Grand Nile Cairo Hotel',
      description: 'Luxury 5-star riverside hotel in central Cairo.',
      starRating: 5,
      address: '1122 Corniche El Nil, Cairo, Egypt',
      city: cairoCity._id,
      cityName: cairoCity.name,
      country: egyptCountry._id,
      countryCode: 'EG',
      amenities: [
        'Wi-Fi',
        'Pool',
        'Spa',
        'Gym',
        'Restaurant',
        'Airport Shuttle',
      ],
      images: h1Images,
      contactEmail: 'reservations@grandnilecairo.test',
      contactPhone: '+20227951000',
      baseCurrency: CURRENCY,
      isActive: true,
      policies: h1Policies,
    });

    const h2 = await hotelModel.create({
      name: 'Cairo Oasis Boutique Hotel',
      description: 'Cozy unrated boutique hotel in Zamalek, Cairo.',
      starRating: 4,
      address: '26 July Corridor, Zamalek, Cairo, Egypt',
      city: cairoCity._id,
      cityName: cairoCity.name,
      country: egyptCountry._id,
      countryCode: 'EG',
      amenities: ['Wi-Fi', 'Breakfast', 'Terrace'],
      images: [writeUploadImage(uploadDir, 'hotels', 'jpg')],
      contactEmail: 'stay@cairooasis.test',
      baseCurrency: CURRENCY,
      isActive: true,
      policies: h1Policies,
      averageRating: 0,
      reviewCount: 0,
    });

    const h4 = await hotelModel.create({
      name: 'Luxor Karnak Palace',
      description: 'Historic Nile-view resort near Karnak Temple in Luxor.',
      starRating: 5,
      address: 'Khaled Ibn El Walid St, Luxor, Egypt',
      city: luxorCity._id,
      cityName: luxorCity.name,
      country: egyptCountry._id,
      countryCode: 'EG',
      amenities: ['Wi-Fi', 'Pool', 'Nile View', 'Restaurant'],
      images: [writeUploadImage(uploadDir, 'hotels', 'png')],
      contactEmail: 'stay@luxorkarnak.test',
      baseCurrency: CURRENCY,
      isActive: true,
      policies: h1Policies,
    });

    await assignmentModel.create([
      {
        moderator: m3._id,
        providerType: ProviderType.HOTEL,
        hotel: h1._id,
        assignedBy: adminUser._id,
      },
      {
        moderator: m4._id,
        providerType: ProviderType.HOTEL,
        hotel: h2._id,
        assignedBy: adminUser._id,
      },
    ]);

    const makeRoom = (
      hotelId: Types.ObjectId,
      name: string,
      price: number,
      totalUnits = 1,
    ) =>
      roomModel.create({
        hotel: hotelId,
        name,
        roomType: 'Standard Double',
        numberOfBeds: 1,
        maxOccupancy: 2,
        maxAdults: 2,
        maxChildren: 1,
        bedConfiguration: '1 King Bed',
        basePricePerNight: price,
        currency: CURRENCY,
        totalUnits,
        amenities: ['Wi-Fi', 'AC', 'TV'],
        isActive: true,
      });

    const r1 = await makeRoom(h1._id, 'Room 101', 1000, 1);
    const r2 = await makeRoom(h1._id, 'Room 102', 1500, 1);
    const r3 = await makeRoom(h1._id, 'Room 103', 1200, 1);
    const r4 = await makeRoom(h1._id, 'Room 104', 1100, 1);
    const r5 = await makeRoom(h1._id, 'Room 105', 1300, 1);
    const r6 = await makeRoom(h1._id, 'Room 106', 2000, 1);
    const r7 = await makeRoom(h1._id, 'Room 107', 2000, 1);
    const r8 = await makeRoom(h1._id, 'Room 108', 900, 1);

    const h2r1 = await makeRoom(h2._id, 'Oasis Room A', 800, 1);
    const h2r2 = await makeRoom(h2._id, 'Oasis Room B', 800, 1);
    const h4r1 = await makeRoom(h4._id, 'Karnak Suite', 1400, 2);

    // Seed RoomAvailability for D+1 to D+30
    const availDocs: Array<{
      hotel: Types.ObjectId;
      room: Types.ObjectId;
      date: Date;
      totalUnits: number;
      bookedUnits: number;
      heldUnits: number;
      isBlocked: boolean;
      blockReason?: string;
    }> = [];

    const allH1Rooms = [r1, r2, r3, r4, r5, r6, r7, r8];
    for (let offset = 1; offset <= 30; offset += 1) {
      const date = addDays(evalDate, offset);
      for (const room of allH1Rooms) {
        let bookedUnits = 0;
        let isBlocked = false;
        let blockReason: string | undefined;

        // R5 blocked D+5..D+8
        if (room._id.equals(r5._id) && offset >= 5 && offset <= 8) {
          isBlocked = true;
          blockReason = 'Scheduled renovation (Seed List R5)';
        }
        // R1 booked D+20..D+21 (HB2: D+20 to D+22)
        if (room._id.equals(r1._id) && offset >= 20 && offset < 22) {
          bookedUnits = 1;
        }
        // R4 booked D+6 (HB5: D+6 to D+7)
        if (room._id.equals(r4._id) && offset === 6) {
          bookedUnits = 1;
        }
        // R8 booked D+5 (HB4: D+5 to D+6)
        if (room._id.equals(r8._id) && offset === 5) {
          bookedUnits = 1;
        }

        availDocs.push({
          hotel: h1._id,
          room: room._id,
          date,
          totalUnits: room.totalUnits,
          bookedUnits,
          heldUnits: 0,
          isBlocked,
          blockReason,
        });
      }

      for (const room of [h2r1, h2r2]) {
        availDocs.push({
          hotel: h2._id,
          room: room._id,
          date,
          totalUnits: room.totalUnits,
          bookedUnits: 0,
          heldUnits: 0,
          isBlocked: false,
        });
      }

      availDocs.push({
        hotel: h4._id,
        room: h4r1._id,
        date,
        totalUnits: h4r1.totalUnits,
        bookedUnits: 0,
        heldUnits: 0,
        isBlocked: false,
      });
    }
    await availabilityModel.insertMany(availDocs);

    const createPaidHotelBooking = async (params: {
      ref: string;
      user: UserDocument;
      room: RoomDocument;
      checkInOffset: number;
      checkOutOffset: number;
      guestName: string;
      guestEmail: string;
    }) => {
      const nights = params.checkOutOffset - params.checkInOffset;
      const total = params.room.basePricePerNight * nights;
      const booking = await hotelBookingModel.create({
        bookingReference: params.ref,
        user: params.user._id,
        hotel: h1._id,
        rooms: [
          {
            room: params.room._id,
            roomName: params.room.name,
            quantity: 1,
            averagePricePerNight: params.room.basePricePerNight,
            nights,
            subtotal: total,
            guestCount: 2,
            adults: 2,
            childrenAges: [],
          },
        ],
        checkInDate: addDays(evalDate, params.checkInOffset),
        checkOutDate: addDays(evalDate, params.checkOutOffset),
        nights,
        guestCount: 2,
        primaryGuestName: params.guestName,
        primaryGuestEmail: params.guestEmail,
        totalPrice: total,
        currency: CURRENCY,
        status: BookingStatus.CONFIRMED,
        policyAcceptedAt: now,
        policyAcceptedBy: params.user._id,
        policySnapshot: h1Policies,
        confirmedAt: now,
      });
      const pi = await createConfirmedStripePayment(
        stripe,
        total,
        `Passportly hotel booking ${params.ref}`,
        {
          bookingType: BookingType.HOTEL,
          bookingId: String(booking._id),
          userId: String(params.user._id),
        },
      );
      const payment = await paymentModel.create({
        user: params.user._id,
        bookingType: BookingType.HOTEL,
        hotelBooking: booking._id,
        purpose: PaymentPurpose.BOOKING,
        amount: total,
        currency: CURRENCY,
        provider: 'stripe',
        stripePaymentIntentId: pi.id,
        status: PaymentStatus.SUCCEEDED,
        policyAcceptedAt: now,
        paidAt: now,
      });
      booking.payment = payment._id;
      await booking.save();
      return { booking, payment };
    };

    // HB1: U1 Completed stay on H1 R7 (check-out before D, no review yet)
    await hotelBookingModel.create({
      bookingReference: 'EVALHB01',
      user: u1._id,
      hotel: h1._id,
      rooms: [
        {
          room: r7._id,
          roomName: r7.name,
          quantity: 1,
          averagePricePerNight: r7.basePricePerNight,
          nights: 2,
          subtotal: 4000,
          guestCount: 2,
          adults: 2,
          childrenAges: [],
        },
      ],
      checkInDate: addDays(evalDate, -5),
      checkOutDate: addDays(evalDate, -3),
      nights: 2,
      guestCount: 2,
      primaryGuestName: 'Abdelaziz Mohamed',
      primaryGuestEmail: u1.email,
      totalPrice: 4000,
      currency: CURRENCY,
      status: BookingStatus.COMPLETED,
      policyAcceptedAt: addDays(evalDate, -10),
      policyAcceptedBy: u1._id,
      policySnapshot: h1Policies,
      confirmedAt: addDays(evalDate, -10),
    });

    // HB2: U1 protected stay on H1 R1, D+20..D+22, CONFIRMED (Stripe) - never cancel
    await createPaidHotelBooking({
      ref: 'EVALHB02',
      user: u1,
      room: r1,
      checkInOffset: 20,
      checkOutOffset: 22,
      guestName: 'Abdelaziz Mohamed',
      guestEmail: u1.email,
    });

    // HB3: Expired reservation (>10 min hold, rooms released)
    await hotelBookingModel.create({
      bookingReference: 'EVALHB03',
      user: u2._id,
      hotel: h1._id,
      rooms: [
        {
          room: r2._id,
          roomName: r2.name,
          quantity: 1,
          averagePricePerNight: r2.basePricePerNight,
          nights: 2,
          subtotal: 3000,
          guestCount: 2,
          adults: 2,
          childrenAges: [],
        },
      ],
      checkInDate: addDays(evalDate, 10),
      checkOutDate: addDays(evalDate, 12),
      nights: 2,
      guestCount: 2,
      primaryGuestName: 'Nadia Hassan',
      primaryGuestEmail: u2.email,
      totalPrice: 3000,
      currency: CURRENCY,
      status: BookingStatus.EXPIRED,
      holdExpiresAt: new Date(now.getTime() - 20 * 60 * 1000),
      policyAcceptedAt: new Date(now.getTime() - 30 * 60 * 1000),
      policyAcceptedBy: u2._id,
      policySnapshot: h1Policies,
    });

    // HB4: U2 fallback reservation on H1 R8, D+5..D+6 (900 EGP -> 50% refund = 450 EGP)
    await createPaidHotelBooking({
      ref: 'EVALHB04',
      user: u2,
      room: r8,
      checkInOffset: 5,
      checkOutOffset: 6,
      guestName: 'Nadia Hassan',
      guestEmail: u2.email,
    });

    // HB5: U2 conflict reservation on H1 R4, D+6..D+7
    await createPaidHotelBooking({
      ref: 'EVALHB05',
      user: u2,
      room: r4,
      checkInOffset: 6,
      checkOutOffset: 7,
      guestName: 'Nadia Hassan',
      guestEmail: u2.email,
    });

    // HB6: U1 cancelled reservation (history)
    await hotelBookingModel.create({
      bookingReference: 'EVALHB06',
      user: u1._id,
      hotel: h1._id,
      rooms: [
        {
          room: r3._id,
          roomName: r3.name,
          quantity: 1,
          averagePricePerNight: r3.basePricePerNight,
          nights: 2,
          subtotal: 2400,
          guestCount: 2,
          adults: 2,
          childrenAges: [],
        },
      ],
      checkInDate: addDays(evalDate, 14),
      checkOutDate: addDays(evalDate, 16),
      nights: 2,
      guestCount: 2,
      primaryGuestName: 'Abdelaziz Mohamed',
      primaryGuestEmail: u1.email,
      totalPrice: 2400,
      currency: CURRENCY,
      status: BookingStatus.CANCELLED,
      cancelledAt: now,
      cancellationReason: 'Seeded historical hotel cancellation',
      refundAmount: 2400,
      policyAcceptedAt: now,
      policyAcceptedBy: u1._id,
      policySnapshot: h1Policies,
    });

    // RV1: 11 reviews on H1 from 11 distinct COMPLETED stays (including one by U5)
    const reviewers = [u5, u2, u6, u7, u2, u6, u7, u2, u6, u7, u2];
    const seededReviews: ReviewDocument[] = [];
    for (let i = 0; i < 11; i += 1) {
      const reviewer = reviewers[i];
      const pastStay = await hotelBookingModel.create({
        bookingReference: `EVALRV${String(i + 1).padStart(2, '0')}`,
        user: reviewer._id,
        hotel: h1._id,
        rooms: [
          {
            room: r1._id,
            roomName: r1.name,
            quantity: 1,
            averagePricePerNight: 1000,
            nights: 1,
            subtotal: 1000,
            guestCount: 2,
            adults: 2,
            childrenAges: [],
          },
        ],
        checkInDate: addDays(evalDate, -(15 + i * 2)),
        checkOutDate: addDays(evalDate, -(14 + i * 2)),
        nights: 1,
        guestCount: 2,
        primaryGuestName: `${reviewer.firstName} ${reviewer.lastName}`,
        primaryGuestEmail: reviewer.email,
        totalPrice: 1000,
        currency: CURRENCY,
        status: BookingStatus.COMPLETED,
        policyAcceptedAt: addDays(evalDate, -(20 + i * 2)),
        policyAcceptedBy: reviewer._id,
        policySnapshot: h1Policies,
        confirmedAt: addDays(evalDate, -(20 + i * 2)),
      });
      const rating = (i % 3) + 3; // 3, 4, 5
      const rev = await reviewModel.create({
        hotel: h1._id,
        booking: pastStay._id,
        user: reviewer._id,
        rating,
        title: `Great Cairo Stay #${i + 1}`,
        comment: `Clean rooms, Nile view, and courteous staff (review #${i + 1}).`,
      });
      seededReviews.push(rev);
    }
    const avgRating =
      seededReviews.reduce((acc, r) => acc + r.rating, 0) /
      seededReviews.length;
    h1.averageRating = Number(avgRating.toFixed(2));
    h1.reviewCount = seededReviews.length;
    await h1.save();

    // -----------------------------------------------------------------------
    // 9. SEED ITINERARIES (I1-I7, I3c) & FX1
    // -----------------------------------------------------------------------
    logger.log('Creating itineraries (I1-I7, I3c) and FX rates (FX1)...');

    // I1: U1 private, Egypt, start D+5, 4 days: Cairo, Cairo, Luxor, Luxor
    const i1 = await itineraryModel.create({
      user: u1._id,
      title: 'Cairo & Luxor Classic',
      description: 'Four-day private Egypt itinerary across Cairo and Luxor.',
      countries: [egyptCountry._id],
      startDate: addDays(evalDate, 5),
      displayCurrency: CURRENCY,
      visibility: ItineraryVisibility.PRIVATE,
      days: [
        {
          dayNumber: 1,
          date: addDays(evalDate, 5),
          city: cairoCity._id,
          cityName: cairoCity.name,
          title: 'Arrival in Cairo',
          notes: 'Check in and evening walk along the Nile.',
        },
        {
          dayNumber: 2,
          date: addDays(evalDate, 6),
          city: cairoCity._id,
          cityName: cairoCity.name,
          title: 'Pyramids & Museum',
          notes: 'Full day sightseeing in Giza and downtown Cairo.',
        },
        {
          dayNumber: 3,
          date: addDays(evalDate, 7),
          city: luxorCity._id,
          cityName: luxorCity.name,
          title: 'East Bank Luxor',
          notes: 'Fly to Luxor and visit Karnak Temple.',
        },
        {
          dayNumber: 4,
          date: addDays(evalDate, 8),
          city: luxorCity._id,
          cityName: luxorCity.name,
          title: 'West Bank Valley of the Kings',
          notes: 'Morning tour and return evening flight.',
        },
      ],
    });
    for (let idx = 0; idx < i1.days.length; idx += 1) {
      const day = i1.days[idx];
      await activityModel.create({
        itinerary: i1._id,
        dayId: day._id!,
        user: u1._id,
        title: `Day ${idx + 1} Highlight Activity`,
        description: `Planned activity for ${day.cityName}.`,
        category: 'Sightseeing',
        attraction: idx === 1 && cairoAttraction ? cairoAttraction._id : null,
        locationName: day.cityName,
        startTime: '10:00',
        endTime: '13:00',
        orderIndex: 0,
      });
    }

    // I2: U1 public, title contains "Nile", Egypt, 5 days, activities with images, budget + transport
    const i2 = await itineraryModel.create({
      user: u1._id,
      title: 'Nile Heritage Explorer',
      description: 'Five-day public journey down the Nile from Cairo to Luxor.',
      countries: [egyptCountry._id],
      startDate: addDays(evalDate, 10),
      displayCurrency: CURRENCY,
      visibility: ItineraryVisibility.PUBLIC,
      coverImageUrl: i2Img.url,
      days: Array.from({ length: 5 }, (_, idx) => ({
        dayNumber: idx + 1,
        date: addDays(evalDate, 10 + idx),
        city: idx < 2 ? cairoCity._id : luxorCity._id,
        cityName: idx < 2 ? cairoCity.name : luxorCity.name,
        title: `Nile Day ${idx + 1}`,
        notes: `Guided Nile itinerary day ${idx + 1}.`,
      })),
    });
    await activityModel.create({
      itinerary: i2._id,
      dayId: i2.days[0]._id!,
      user: u1._id,
      title: 'Giza Plateau & Felucca Ride',
      description: 'Pyramids visit followed by sunset Nile sail.',
      category: 'Sightseeing',
      images: [i2Img],
      orderIndex: 0,
    });
    await budgetModel.create({
      itinerary: i2._id,
      dayId: i2.days[0]._id!,
      user: u1._id,
      category: BudgetCategory.FOOD,
      title: 'Nile Dinner Cruise',
      amount: 800,
      currency: CURRENCY,
    });
    await transportModel.create({
      itinerary: i2._id,
      user: u1._id,
      fromCity: cairoCity._id,
      toCity: luxorCity._id,
      fromCityName: cairoCity.name,
      toCityName: luxorCity.name,
      mode: TransportMode.FLIGHT,
      departureDayId: i2.days[2]._id!,
      amount: 1000,
      currency: CURRENCY,
    });

    // I3: U1 public itinerary with EXACTLY 60 days; I3c: U2 clone of I3
    const i3 = await itineraryModel.create({
      user: u1._id,
      title: 'Grand 60-Day Egypt Odyssey',
      description:
        'Disposable 60-day public itinerary for max-day limit tests.',
      countries: [egyptCountry._id],
      startDate: addDays(evalDate, 15),
      displayCurrency: CURRENCY,
      visibility: ItineraryVisibility.PUBLIC,
      cloneCount: 1,
      days: Array.from({ length: 60 }, (_, idx) => ({
        dayNumber: idx + 1,
        date: addDays(evalDate, 15 + idx),
        city: idx % 2 === 0 ? cairoCity._id : luxorCity._id,
        cityName: idx % 2 === 0 ? cairoCity.name : luxorCity.name,
        title: `Odyssey Day ${idx + 1}`,
      })),
    });
    await itineraryModel.create({
      user: u2._id,
      title: 'Grand 60-Day Egypt Odyssey (Copy)',
      description: i3.description,
      countries: [egyptCountry._id],
      startDate: i3.startDate,
      displayCurrency: CURRENCY,
      visibility: ItineraryVisibility.PRIVATE,
      clonedFromItinerary: i3._id,
      clonedFromUser: u1._id,
      days: i3.days.map((d) => ({
        dayNumber: d.dayNumber,
        date: d.date,
        city: d.city,
        cityName: d.cityName,
        title: d.title,
      })),
    });

    // I4: U1 private budget itinerary -> exact total 4,500 EGP
    const i4 = await itineraryModel.create({
      user: u1._id,
      title: 'Egypt Exact Budget Plan',
      description: 'Exact EGP budget verification itinerary (total 4,500 EGP).',
      countries: [egyptCountry._id],
      startDate: addDays(evalDate, 5),
      displayCurrency: CURRENCY,
      visibility: ItineraryVisibility.PRIVATE,
      days: [
        {
          dayNumber: 1,
          date: addDays(evalDate, 5),
          city: cairoCity._id,
          cityName: cairoCity.name,
          title: 'Cairo Budget Day',
        },
        {
          dayNumber: 2,
          date: addDays(evalDate, 6),
          city: luxorCity._id,
          cityName: luxorCity.name,
          title: 'Luxor Budget Day',
        },
      ],
    });
    await budgetModel.create([
      {
        itinerary: i4._id,
        dayId: i4.days[0]._id!,
        user: u1._id,
        category: BudgetCategory.FOOD,
        title: 'Local Meals',
        amount: 500,
        currency: CURRENCY,
      },
      {
        itinerary: i4._id,
        dayId: i4.days[0]._id!,
        user: u1._id,
        category: BudgetCategory.ACCOMMODATION,
        title: 'Hotel Night',
        amount: 2000,
        currency: CURRENCY,
      },
      {
        itinerary: i4._id,
        dayId: i4.days[0]._id!,
        user: u1._id,
        category: BudgetCategory.LOCAL_TRANSPORTATION,
        title: 'City Metro & Taxi',
        amount: 300,
        currency: CURRENCY,
      },
      {
        itinerary: i4._id,
        dayId: i4.days[1]._id!,
        user: u1._id,
        category: BudgetCategory.ACTIVITIES,
        title: 'Temple Entry Ticket',
        amount: 700,
        currency: CURRENCY,
      },
    ]);
    await transportModel.create({
      itinerary: i4._id,
      user: u1._id,
      fromCity: cairoCity._id,
      toCity: luxorCity._id,
      fromCityName: cairoCity.name,
      toCityName: luxorCity.name,
      mode: TransportMode.FLIGHT,
      departureDayId: i4.days[1]._id!,
      amount: 1000,
      currency: CURRENCY,
    });

    // I5: U1 private mixed-currency: food 1,000 EGP + activity 50 USD
    const i5 = await itineraryModel.create({
      user: u1._id,
      title: 'Mixed Currency Budget Plan',
      description: 'Food 1,000 EGP + Activity 50 USD for FX conversion tests.',
      countries: [egyptCountry._id],
      startDate: addDays(evalDate, 7),
      displayCurrency: CURRENCY,
      visibility: ItineraryVisibility.PRIVATE,
      days: [
        {
          dayNumber: 1,
          date: addDays(evalDate, 7),
          city: cairoCity._id,
          cityName: cairoCity.name,
          title: 'Mixed Currency Day',
        },
      ],
    });
    await budgetModel.create([
      {
        itinerary: i5._id,
        dayId: i5.days[0]._id!,
        user: u1._id,
        category: BudgetCategory.FOOD,
        title: 'Cairo Dining',
        amount: 1000,
        currency: 'EGP',
      },
      {
        itinerary: i5._id,
        dayId: i5.days[0]._id!,
        user: u1._id,
        category: BudgetCategory.ACTIVITIES,
        title: 'Private Guide',
        amount: 50,
        currency: 'USD',
      },
    ]);

    // I6: U5 public (hidden after U5 deactivation); I7: U2 public (reported in REP4)
    await itineraryModel.create({
      user: u5._id,
      title: 'Salma Cairo Weekend',
      description: 'U5 public itinerary (hidden upon account deactivation).',
      countries: [egyptCountry._id],
      startDate: addDays(evalDate, 12),
      displayCurrency: CURRENCY,
      visibility: ItineraryVisibility.PUBLIC,
      days: [
        {
          dayNumber: 1,
          date: addDays(evalDate, 12),
          city: cairoCity._id,
          cityName: cairoCity.name,
          title: 'Old Cairo Walk',
        },
      ],
    });
    const i7 = await itineraryModel.create({
      user: u2._id,
      title: 'Nadia Nile Highlights',
      description: 'U2 public itinerary reported in REP4.',
      countries: [egyptCountry._id],
      startDate: addDays(evalDate, 14),
      displayCurrency: CURRENCY,
      visibility: ItineraryVisibility.PUBLIC,
      days: [
        {
          dayNumber: 1,
          date: addDays(evalDate, 14),
          city: luxorCity._id,
          cityName: luxorCity.name,
          title: 'Luxor Riverfront',
        },
      ],
    });

    // FX1: Cached exchange rates for today
    const fxExpires = addDays(now, 1);
    await exchangeRateModel.insertMany([
      {
        baseCurrency: 'USD',
        targetCurrency: 'EGP',
        rate: 50,
        fetchedAt: now,
        expiresAt: fxExpires,
        source: 'FXRatesAPI',
      },
      {
        baseCurrency: 'EGP',
        targetCurrency: 'USD',
        rate: 0.02,
        fetchedAt: now,
        expiresAt: fxExpires,
        source: 'FXRatesAPI',
      },
      {
        baseCurrency: 'EUR',
        targetCurrency: 'EGP',
        rate: 54,
        fetchedAt: now,
        expiresAt: fxExpires,
        source: 'FXRatesAPI',
      },
      {
        baseCurrency: 'EGP',
        targetCurrency: 'EUR',
        rate: 0.0185,
        fetchedAt: now,
        expiresAt: fxExpires,
        source: 'FXRatesAPI',
      },
    ]);

    // -----------------------------------------------------------------------
    // 10. SEED BLOG POSTS (P1-P15), TAGS, COMMENTS (C1, C2, C3), LIKES (L1)
    // -----------------------------------------------------------------------
    logger.log('Creating blog posts (P1-P15), comments, and likes...');

    const upsertTag = async (name: string) =>
      tagModel.findOneAndUpdate(
        { slug: name.toLowerCase() },
        {
          $setOnInsert: { name: name.toLowerCase(), slug: name.toLowerCase() },
          $inc: { usageCount: 1 },
        },
        { upsert: true, new: true },
      );

    const tagEgypt = await upsertTag('egypt');
    const tagNile = await upsertTag('nile');
    const tagLuxor = await upsertTag('luxor');
    const tagDrafts = await upsertTag('drafts');

    // P1: U1 draft with 2 tags and 1 image
    await blogPostModel.create({
      author: u1._id,
      title: 'Draft Notes on Red Sea Diving',
      slug: 'draft-notes-red-sea-diving',
      content: 'Unpublished draft travel notes covering diving spots in Egypt.',
      excerpt: 'Work in progress travel draft.',
      status: PostStatus.DRAFT,
      tags: ['egypt', 'drafts'],
      tagRefs: [tagEgypt._id, tagDrafts._id],
      images: [p1Img],
    });

    // P2: U1 published, tags egypt + nile, 2 JPG/PNG images; C1 & L1 by U2, C2 by U5 (REP2), C3 by U6 (MOD1)
    const p2 = await blogPostModel.create({
      author: u1._id,
      title: 'Sailing the Nile Through Egypt',
      slug: 'sailing-the-nile-through-egypt',
      content:
        'A complete guide to sailing along the Nile river between Cairo and Upper Egypt.',
      excerpt: 'Essential Nile sailing guide across Egypt.',
      status: PostStatus.PUBLISHED,
      tags: ['egypt', 'nile'],
      tagRefs: [tagEgypt._id, tagNile._id],
      images: p2Imgs,
      likesCount: 1,
      commentsCount: 3,
      attachedItinerary: i2._id,
      publishedAt: addDays(now, -3),
    });
    await likeModel.create({ post: p2._id, user: u2._id }); // L1
    await commentModel.create({
      post: p2._id,
      author: u2._id,
      content: 'Loved this Nile guide! Super helpful tips.', // C1
    });
    const c2 = await commentModel.create({
      post: p2._id,
      author: u5._id,
      content: 'Suspicious promotional comment reported in REP2.', // C2 (also U5 comment for ACC-S07)
    });
    await commentModel.create({
      post: p2._id,
      author: u6._id,
      content: 'Unreported comment C3 ready for direct admin moderation.', // C3 (MOD1)
    });

    // P3: U2 published
    await blogPostModel.create({
      author: u2._id,
      title: 'Cairo Street Food Favorites',
      slug: 'cairo-street-food-favorites',
      content:
        'From koshary to freshly baked baladi bread, here are my favorite Cairo stops.',
      excerpt: 'Best street food spots in Cairo.',
      status: PostStatus.PUBLISHED,
      tags: ['egypt'],
      tagRefs: [tagEgypt._id],
      publishedAt: addDays(now, -4),
    });

    // P4-P14: 11 published posts containing "Luxor" + tag luxor, distinct likes+comments scores,
    // except P13 & P14 have the SAME score (1) with DIFFERENT publishedAt dates
    const luxorAuthors = [u1, u2, u6, u7, u1, u2, u6, u7, u1, u2, u6];
    const luxorPosts: BlogPostDocument[] = [];
    // Distinct scores for P4..P12: 10, 9, 8, 7, 6, 5, 4, 3, 2; and P13=1, P14=1
    const targetScores = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 1];
    const likerPool = [u1, u2, u5, u6, u7, m1, m2, m3, m4, m5];

    for (let i = 0; i < 11; i += 1) {
      const postNum = i + 4; // P4..P14
      const score = targetScores[i];
      const likesCount = Math.min(score, 6);
      const commentsCount = score - likesCount;
      const post = await blogPostModel.create({
        author: luxorAuthors[i]._id,
        title: `Luxor Travel Journal #${postNum}`,
        slug: `luxor-travel-journal-${postNum}`,
        content: `Exploring temples, tombs, and sunset feluccas in Luxor (story P${postNum}).`,
        excerpt: `Luxor highlights from story P${postNum}.`,
        status: PostStatus.PUBLISHED,
        tags: ['luxor', 'egypt'],
        tagRefs: [tagLuxor._id, tagEgypt._id],
        likesCount,
        commentsCount,
        publishedAt: addDays(now, -(20 - i)), // distinct dates, incl. P13 vs P14
      });
      for (let l = 0; l < likesCount; l += 1) {
        await likeModel.create({ post: post._id, user: likerPool[l]._id });
      }
      for (let c = 0; c < commentsCount; c += 1) {
        await commentModel.create({
          post: post._id,
          author: likerPool[c]._id,
          content: `Great Luxor photo set #${c + 1}!`,
        });
      }
      luxorPosts.push(post);
    }
    const p5 = luxorPosts[1]; // P5 (reported in REP1)
    // P6 is luxorPosts[2] (unreported for MOD1)

    // P15: U5 published post (disposable traveler)
    await blogPostModel.create({
      author: u5._id,
      title: 'Salma First Trip to Aswan',
      slug: 'salma-first-trip-aswan',
      content: 'Published post owned by disposable traveler U5.',
      excerpt: 'U5 published travel story.',
      status: PostStatus.PUBLISHED,
      tags: ['egypt'],
      tagRefs: [tagEgypt._id],
      publishedAt: addDays(now, -2),
    });

    // -----------------------------------------------------------------------
    // 11. SEED REPORTS (REP1-REP4), AUDIT LOGS (LOG1), NOTIFICATIONS (NOT1)
    // -----------------------------------------------------------------------
    logger.log(
      'Creating open reports (REP1-REP4), audit logs (LOG1), and notifications (NOT1)...',
    );

    await reportModel.create([
      {
        reporter: u2._id,
        targetType: ReportTargetType.BLOG_POST,
        targetId: p5._id,
        reason: 'Spam or promotional links',
        details: 'REP1: Reported blog post P5 for admin moderation.',
        status: ReportStatus.PENDING,
      },
      {
        reporter: u1._id,
        targetType: ReportTargetType.COMMENT,
        targetId: c2._id,
        reason: 'Inappropriate or offensive content',
        details: 'REP2: Reported comment C2 on P2.',
        status: ReportStatus.PENDING,
      },
      {
        reporter: u2._id,
        targetType: ReportTargetType.REVIEW,
        targetId: seededReviews[0]._id,
        reason: 'Misleading or unsafe travel advice',
        details: 'REP3: Reported hotel review in RV1.',
        status: ReportStatus.PENDING,
      },
      {
        reporter: u1._id,
        targetType: ReportTargetType.ITINERARY,
        targetId: i7._id,
        reason: 'Copyright or privacy violation',
        details: 'REP4: Reported public itinerary I7.',
        status: ReportStatus.PENDING,
      },
    ]);

    await auditLogModel.create([
      {
        actor: adminUser._id,
        actorRole: Role.ADMIN,
        action: 'MODERATOR_CREATED',
        targetType: 'User',
        targetId: String(m1._id),
        details: { providerType: 'airline', providerName: al1.name },
      },
      {
        actor: adminUser._id,
        actorRole: Role.ADMIN,
        action: 'REPORT_RESOLVED',
        targetType: 'Report',
        targetId: String(p5._id),
        details: { decision: 'DISMISSED', note: 'Seeded prior audit entry' },
      },
      {
        actor: adminUser._id,
        actorRole: Role.ADMIN,
        action: 'PROVIDER_REACTIVATED',
        targetType: 'Airline',
        targetId: String(al4._id),
        details: { providerName: al4.name },
      },
    ]);

    await notificationModel.create([
      {
        recipient: u1._id,
        type: NotificationType.BOOKING_CONFIRMED,
        title: 'Flight Booking Confirmed',
        message:
          'Your flight booking EVALFB01 (NW404 CAI -> LHR) is confirmed.',
        relatedEntityType: 'FlightBooking',
        relatedEntityId: fb1.booking._id,
        isRead: false,
      },
      {
        recipient: u1._id,
        type: NotificationType.REFUND_PROCESSED,
        title: 'Refund update',
        message: 'Your flight booking refund of 1000.00 EGP was issued.',
        relatedEntityType: 'FlightBooking',
        relatedEntityId: fb2.booking._id,
        isRead: false,
      },
      {
        recipient: u1._id,
        type: NotificationType.FLIGHT_SCHEDULE_CHANGED,
        title: 'Flight Schedule Updated',
        message:
          'Your upcoming flight NW404 departure gate/schedule has an advisory update.',
        relatedEntityType: 'Flight',
        relatedEntityId: f4.flight._id,
        isRead: false,
      },
    ]);

    // -----------------------------------------------------------------------
    // 12. WRITE EVALUATOR CHEAT SHEET (docs/EVALUATION_ACCOUNTS.md)
    // -----------------------------------------------------------------------
    const cheatSheet = `# Passportly — Final Evaluation Credentials & Reference Sheet

- **Evaluation Date (D):** \`${formatYmd(evalDate)}\`
- **Platform Currency:** \`${CURRENCY}\`
- **Test Media Pack Directory:** \`${testFilesDir}\`

## Test Accounts

| Seed ID | Role | Email | Password | Status / Notes |
|---|---|---|---|---|
| A1 | ADMIN | \`${adminEmail}\` | *(configured in backend .env \`SEED_ADMIN_PASSWORD\`)* | Active seeded admin |
| U1 | REGISTERED_USER | \`hello@abdelazizmohamed.me\` | \`${EVAL_PASSWORD}\` | Main traveler (EGP); never cancel \`EVALFB01\` or \`EVALHB02\` |
| U2 | REGISTERED_USER | \`u2.traveler@passportly.test\` | \`${EVAL_PASSWORD}\` | Second traveler; fallback bookings \`EVALFB03\` (flight), \`EVALHB04\` (hotel) |
| U3 | REGISTERED_USER | \`u3.suspended@passportly.test\` | \`${EVAL_PASSWORD}\` | \`SUSPENDED\` |
| U4 | REGISTERED_USER | \`u4.locked@passportly.test\` | \`${EVAL_PASSWORD}\` | Locked 15 min (5 failed attempts) — re-run \`npm run eval:live-prep\` before slot |
| U5 | REGISTERED_USER | \`u5.disposable@passportly.test\` | \`${EVAL_PASSWORD}\` | Disposable traveler (no upcoming bookings) |
| U6 | REGISTERED_USER | \`u6.suspendable@passportly.test\` | \`${EVAL_PASSWORD}\` | Traveler for suspension (\`EVALFB04\` on \`AL4\`) |
| U7 | REGISTERED_USER | \`u7.resettable@passportly.test\` | \`${EVAL_PASSWORD}\` | Traveler for admin password reset |
| M1 | AIRLINE_MODERATOR | \`m1.airline@passportly.test\` | \`${EVAL_PASSWORD}\` | Assigned to \`AL1\` (Nile Wings Airlines) |
| M2 | AIRLINE_MODERATOR | \`m2.airline@passportly.test\` | \`${EVAL_PASSWORD}\` | Assigned to \`AL2\` (Red Sea Airways) |
| M3 | HOTEL_MODERATOR | \`m3.hotel@passportly.test\` | \`${EVAL_PASSWORD}\` | Assigned to \`H1\` (Grand Nile Cairo Hotel) |
| M4 | HOTEL_MODERATOR | \`m4.hotel@passportly.test\` | \`${EVAL_PASSWORD}\` | Assigned to \`H2\` (Cairo Oasis Boutique Hotel) |
| M5 | AIRLINE_MODERATOR | \`m5.airline@passportly.test\` | \`${EVAL_PASSWORD}\` | Assigned to \`AL4\` (Delta Sky Charter) |
| NEW-MOD | *(live)* | \`new.mod.live@passportly.test\` | \`TempMod123!\` | Unused email for \`ADM-S01\` |
| NEW-REG | *(live)* | \`new.user.live@passportly.test\` | \`LiveUser123!\` | Unused email for \`ACC-S01\` |

## Key Reference Values for the Evaluator

- **Empty Flight Search (\`EMPTY\`):** \`CAI\` -> \`JFK\` on \`${formatYmd(addDays(evalDate, 25))}\` (0 flights)
- **Time-Zone Flight (\`F7\`):** \`NW707\` (\`CAI\` \`Africa/Cairo\` -> \`HND\` \`Asia/Tokyo\`), Departure UTC: \`${f7.flight.departureTime.toISOString()}\`, Arrival UTC: \`${f7.flight.arrivalTime.toISOString()}\`
- **Inactive Session (\`S1\`):** \`U2\` session JTI \`${s1Jti}\` (backdated > 30 min; refresh with \`npm run eval:live-prep\`)
- **Active Hold on F5 (\`HOLD-F5\`):** \`EVALHLDF5\` (10-min hold; refresh with \`npm run eval:live-prep\`)

## Commands

\`\`\`bash
cd backend
npm run eval:seed -- --date=${formatYmd(evalDate)}   # Clean DB & seed full evaluation pack for date D
npm run eval:live-prep                               # Refresh 15-min lock (U4), 30-min inactive session (S1), 10-min hold (HOLD-F5)
npm run eval:reset -- --date=${formatYmd(evalDate)}  # Restore database after evaluation
\`\`\`
`;
    try {
      const repoDocs = path.resolve(__dirname, '../../../docs');
      const targetDocs =
        repoDocs === '/docs' ? path.resolve(process.cwd(), 'docs') : repoDocs;
      fs.mkdirSync(targetDocs, { recursive: true });
      const cheatSheetPath = path.join(targetDocs, 'EVALUATION_ACCOUNTS.md');
      fs.writeFileSync(cheatSheetPath, cheatSheet, 'utf-8');
      logger.log(`Wrote evaluator cheat sheet to ${cheatSheetPath}`);
    } catch (err) {
      logger.warn(
        `Skipped writing EVALUATION_ACCOUNTS.md (non-fatal): ${err instanceof Error ? err.message : String(err)}`,
      );
    }
    logger.log('Evaluation Pack seed completed successfully!');
  } finally {
    await app.close();
  }
}

if (require.main === module) {
  runEvaluationSeed(parseEvalDateArg()).catch((err) => {
    logger.error('Evaluation seed failed', err);
    process.exit(1);
  });
}
