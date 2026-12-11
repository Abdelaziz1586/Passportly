import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { randomUUID } from 'crypto';
import { Model } from 'mongoose';
import { AppModule } from '../app.module';
import {
  BookingStatus,
  CabinClass,
  PassengerType,
  TripType,
} from '../common/enums';
import {
  UserSession,
  UserSessionDocument,
} from '../modules/auth/schemas/user-session.schema';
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
import { User, UserDocument } from '../modules/users/schemas/user.schema';

const logger = new Logger('EvaluationLivePrep');

async function refreshTimeSensitiveEvaluationData(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule);
  try {
    const userModel = app.get<Model<UserDocument>>(getModelToken(User.name));
    const sessionModel = app.get<Model<UserSessionDocument>>(
      getModelToken(UserSession.name),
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

    const now = new Date();

    // 1. Re-apply U4 15-minute login lock (5 failed attempts)
    const lockUntil = new Date(now.getTime() + 15 * 60 * 1000);
    const u4Res = await userModel.updateOne(
      { email: 'u4.locked@passportly.test' },
      { $set: { failedLoginAttempts: 5, lockoutUntil: lockUntil } },
    );
    logger.log(
      `U4 login lock refreshed until ${lockUntil.toISOString()} (matched: ${u4Res.matchedCount})`,
    );

    // 2. Re-apply S1 inactive session (>30 min old) for U2
    const u2 = await userModel
      .findOne({ email: 'u2.traveler@passportly.test' })
      .lean();
    if (u2) {
      await sessionModel.deleteMany({
        user: u2._id,
        userAgent: 'Evaluation-Inactive-Session',
      });
      const jti = randomUUID();
      const created = new Date(now.getTime() - 40 * 60 * 1000);
      await sessionModel.collection.insertOne({
        user: u2._id,
        jti,
        expiresAt: new Date(now.getTime() - 10 * 60 * 1000),
        revokedAt: null,
        userAgent: 'Evaluation-Inactive-Session',
        ipAddress: '127.0.0.1',
        createdAt: created,
        updatedAt: created,
      });
      logger.log(`S1 inactive session refreshed for U2 (jti: ${jti})`);
    }

    // 3. Re-apply HOLD-F5 (10-minute PENDING_PAYMENT hold on F5 = NW505)
    const u1 = await userModel
      .findOne({ email: 'hello@abdelazizmohamed.me' })
      .lean();
    const f5 = await flightModel.findOne({ flightNumber: 'NW505' }).lean();
    if (u1 && f5) {
      const ecoCabin = await cabinModel
        .findOne({ flight: f5._id, cabinClass: CabinClass.ECONOMY })
        .lean();
      if (ecoCabin) {
        const holdExpiresAt = new Date(now.getTime() + 10 * 60 * 1000);
        await flightBookingModel.deleteOne({ bookingReference: 'EVALHLDF5' });
        await flightBookingModel.create({
          bookingReference: 'EVALHLDF5',
          user: u1._id,
          tripType: TripType.ONE_WAY,
          legs: [
            {
              flight: f5._id,
              cabin: ecoCabin._id,
              cabinClass: CabinClass.ECONOMY,
              departureTime: f5.departureTime,
              arrivalTime: f5.arrivalTime,
              unitPrice: ecoCabin.basePrice,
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
          baseFareTotal: ecoCabin.basePrice,
          extraBaggageTotal: 0,
          taxesAndFees: 0,
          totalPrice: ecoCabin.basePrice,
          currency: 'EGP',
          status: BookingStatus.PENDING_PAYMENT,
          holdExpiresAt,
          policyAcceptedAt: now,
          policyAcceptedBy: u1._id,
        });
        await cabinModel.updateOne(
          { _id: ecoCabin._id },
          {
            $set: {
              heldSeats: 1,
              availableSeats: Math.max(0, ecoCabin.totalSeats - 2),
            },
          },
        );
        logger.log(
          `HOLD-F5 (EVALHLDF5) refreshed until ${holdExpiresAt.toISOString()}`,
        );
      }
    }
  } finally {
    await app.close();
  }
}

refreshTimeSensitiveEvaluationData().catch((err) => {
  logger.error('Evaluation live-prep failed', err);
  process.exit(1);
});
