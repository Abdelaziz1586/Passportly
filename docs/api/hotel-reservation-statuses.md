# Hotel reservation statuses (M2-22)

The protected, assigned-hotel `GET /api/hotels/:id/reservations` response now adds
`paymentStatus: PaymentStatus | null` to each existing paginated booking row.
Booking status and payment status are independent facts.

Only the status of the payment linked by the booking is joined, and only when
the payment also references that same hotel booking with type `hotel`.
Missing or inconsistent links return null; the UI labels that “Not recorded”.
The response never expands the payment object, provider references, metadata,
or client secrets. The original booking field allowlist is preserved.

The table forwards booking status, stay-overlap start/end dates, supported sort
fields, sort order, page and limit to the backend. End dates are exclusive UTC
calendar dates. Pagination applies to the complete filtered hotel dataset.
