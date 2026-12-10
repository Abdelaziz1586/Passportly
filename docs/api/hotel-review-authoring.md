# Hotel review authoring (M2-19)

The client workspace is `/hotels/:hotelId/review?bookingId=:bookingId`.
Booking pages pass the booking ID in the URL; no booking-component import is needed.
The sign-in link preserves that entire URL.

`GET /api/hotel-bookings/:bookingId/review` uses the existing session cookie and
requires `REGISTERED_USER`. It returns only the booking owner's authoring context:

```ts
{
  bookingId: string;
  hotelId: string;
  bookingStatus: BookingStatus;
  checkOutDate: string;
  eligible: boolean;
  review: null | {
    _id: string;
    rating: number;
    title?: string;
    comment: string;
    isHidden: boolean;
    moderatorReply?: { replyText: string; repliedAt: string };
  };
}
```

Invalid IDs return 400; absent sessions return 401; other roles return 403;
missing or other travelers' bookings return 404. Eligibility follows review
creation: a CONFIRMED or COMPLETED stay with check-out at or before today's UTC
midnight. Reading does not complete a booking or create a review.

The public list remains unchanged: it does not expose booking/user IDs or
moderator identity. An author can retrieve their own hidden review to edit or
delete it; editing does not override moderation visibility. Every mutation
continues to use the existing server-side ownership and transaction checks.
