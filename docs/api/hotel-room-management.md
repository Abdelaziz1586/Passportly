# Hotel room management (M2-21)

`GET /api/hotels/:id/rooms/management` requires an admin or the moderator assigned
to this hotel. Unlike public hotel details, it includes both active and inactive
rooms so historical rooms can be edited or reactivated. It accepts `page`, `limit`
(1–100), `sortBy` (`name`, `createdAt`, `basePricePerNight`), and `sortOrder`.
Results use the existing paginated response and explicitly project room fields.
Foreign hotel rooms, booking references and payment data are not returned.

The room directory uses this read endpoint and the existing create/update/delete
routes. Deletion requires confirmation; the server rejects active reservations,
preserves history by soft deactivation, and removes unused rooms.

The management calendar uses the existing protected availability endpoint. Inputs
are date-only UTC values and every range is half-open `[startDate, endDate)`.
POST initializes an entirely new range; PATCH updates an entirely initialized
range. Price `null` restores base pricing. Reserved counters are never submitted
by the UI. Ownership, reserved-unit floors and concurrent changes are rechecked
by the existing transactional services.
