import { ForbiddenException } from '@nestjs/common';
import { Types } from 'mongoose';
import { CabinClass, FlightStatus, Role } from '../../common/enums';
import type { AuthenticatedUser } from '../../common/interfaces/jwt-payload.interface';
import { AirlinesController } from './airlines.controller';
import { AirlineFlightsQuery } from './airline-flights-list.dto';
import { FlightsService } from './flights.service';

describe('Airline Moderator Flights Listing (GET /api/airlines/:id/flights)', () => {
  const airlineId = new Types.ObjectId('665f1c2e8a1b2c3d4e5f6a10');
  const otherAirlineId = new Types.ObjectId('665f1c2e8a1b2c3d4e5f6a11');
  const flightId = new Types.ObjectId('665f1c2e8a1b2c3d4e5f6a20');
  const depAirportId = new Types.ObjectId('665f1c2e8a1b2c3d4e5f6a30');
  const arrAirportId = new Types.ObjectId('665f1c2e8a1b2c3d4e5f6a31');
  const cabinId = new Types.ObjectId('665f1c2e8a1b2c3d4e5f6a40');

  const moderatorUser: AuthenticatedUser = {
    userId: '665f1c2e8a1b2c3d4e5f6a99',
    email: 'mod@airline.com',
    role: Role.AIRLINE_MODERATOR,
    jti: 'jti-1',
    assignedProviderId: airlineId.toString(),
    assignedProviderType: 'airline',
  };

  function makeService(flights: Record<string, unknown>[] = []) {
    const airlineDoc = {
      _id: airlineId,
      name: 'EgyptAir',
      iataCode: 'MS',
      baggagePolicy: {
        checkedBagsIncluded: 1,
        checkedBagMaxWeightKg: 23,
      },
      cancellationPolicy: { tiers: [] },
    };

    const airlineModel = {
      findById: jest.fn(() => ({
        session: jest.fn().mockResolvedValue(airlineDoc),
      })),
    };

    const flightModel = {
      find: jest.fn(() => ({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(flights),
      })),
      countDocuments: jest.fn().mockResolvedValue(flights.length),
    };

    const cabinInventoryModel = {
      find: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue(
          flights.length
            ? [
                {
                  _id: cabinId,
                  flight: flightId,
                  cabinClass: CabinClass.ECONOMY,
                  totalSeats: 120,
                  availableSeats: 110,
                  heldSeats: 4,
                  basePrice: 280,
                  currency: 'USD',
                  isActive: true,
                },
              ]
            : [],
        ),
      })),
    };

    const airportModel = {
      find: jest.fn(() => ({
        select: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([
          {
            _id: depAirportId,
            iataCode: 'CAI',
            name: 'Cairo International',
            cityName: 'Cairo',
            countryCode: 'EG',
            timezone: 'Africa/Cairo',
          },
          {
            _id: arrAirportId,
            iataCode: 'LHR',
            name: 'London Heathrow',
            cityName: 'London',
            countryCode: 'GB',
            timezone: 'Europe/London',
          },
        ]),
      })),
    };

    const service = new FlightsService(
      airlineModel as never,
      flightModel as never,
      cabinInventoryModel as never,
      {} as never,
      {} as never,
      { airportModel } as never,
      {} as never,
    );

    return { service, flightModel, airlineModel };
  }

  it('delegates from AirlinesController to FlightsService.listAirlineFlights', async () => {
    const listAirlineFlights = jest
      .fn()
      .mockResolvedValue({ data: [], total: 0 });
    const controller = new AirlinesController(
      { listAirlineFlights } as unknown as FlightsService,
      {} as never,
    );
    const query = Object.assign(new AirlineFlightsQuery(), {
      page: 2,
      limit: 10,
    });

    await controller.listAirlineFlights(
      airlineId.toString(),
      moderatorUser,
      query,
    );
    expect(listAirlineFlights).toHaveBeenCalledWith(
      airlineId.toString(),
      moderatorUser,
      query,
    );
  });

  it('blocks airline moderators from listing another airline flights', async () => {
    const { service } = makeService([]);
    const otherMod: AuthenticatedUser = {
      ...moderatorUser,
      assignedProviderId: otherAirlineId.toString(),
    };

    await expect(
      service.listAirlineFlights(
        airlineId.toString(),
        otherMod,
        new AirlineFlightsQuery(),
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('returns flights with local airport times and full cabin management inventory', async () => {
    const futureDeparture = new Date('2027-06-15T10:00:00.000Z');
    const futureArrival = new Date('2027-06-15T15:15:00.000Z');
    const { service } = makeService([
      {
        _id: flightId,
        airline: airlineId,
        flightNumber: 'MS777',
        departureAirport: depAirportId,
        arrivalAirport: arrAirportId,
        departureTime: futureDeparture,
        arrivalTime: futureArrival,
        durationMinutes: 315,
        stopsCount: 0,
        aircraftType: 'Boeing 787',
        baseCurrency: 'USD',
        status: FlightStatus.SCHEDULED,
      },
    ]);

    const res = await service.listAirlineFlights(
      airlineId.toString(),
      moderatorUser,
      new AirlineFlightsQuery(),
    );

    expect(res.total).toBe(1);
    expect(res.data[0]).toMatchObject({
      id: flightId.toString(),
      flightNumber: 'MS777',
      status: FlightStatus.SCHEDULED,
      departureAirport: { iataCode: 'CAI', timezone: 'Africa/Cairo' },
      arrivalAirport: { iataCode: 'LHR', timezone: 'Europe/London' },
    });
    expect(res.data[0].cabins[0]).toMatchObject({
      cabinClass: CabinClass.ECONOMY,
      totalSeats: 120,
      availableSeats: 110,
      heldSeats: 4,
      basePrice: 280,
    });
  });
});
