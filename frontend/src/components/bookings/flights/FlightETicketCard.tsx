'use client';

import * as React from 'react';
import { Download, Plane, Printer, Ticket } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import {
  formatCabinLabel,
  formatDuration,
  formatMoney,
  getFlightETicketPdfUrl,
  type ETicketResponse,
} from '@/lib/api/bookings';

export interface FlightETicketCardProps {
  ticket: ETicketResponse;
}

export function FlightETicketCard({ ticket }: FlightETicketCardProps) {
  const pdfUrl = getFlightETicketPdfUrl(ticket.bookingId);

  return (
    <Card className="space-y-5 border-primary/30 print:border-border print:shadow-none">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Ticket className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-bold text-text">Electronic Ticket (E-Ticket)</h2>
          </div>
          <p className="text-xs text-text-muted">
            Booking Reference (PNR):{' '}
            <span className="font-mono text-sm font-bold text-text">{ticket.bookingReference}</span>
            {ticket.issuedAt
              ? ` • Issued ${new Date(ticket.issuedAt).toLocaleString()}`
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print E-Ticket
          </Button>
          <a href={pdfUrl} target="_blank" rel="noopener noreferrer">
            <Button variant="primary" size="sm">
              <Download className="h-4 w-4" />
              Download PDF
            </Button>
          </a>
        </div>
      </div>

      {/* Flight Legs with Airport Timezones */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
          Flight Itinerary (Local Airport Times)
        </h3>
        {ticket.legs.map((leg) => (
          <div
            key={`${leg.flightId}-${leg.segment}`}
            className="rounded-xl border border-border bg-bg p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Plane className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold text-text">
                  {leg.airline.name} ({leg.flightNumber})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="primary">{formatCabinLabel(leg.cabinClass)}</Badge>
                <Badge variant="neutral">{formatDuration(leg.durationMinutes)}</Badge>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold uppercase text-text-subtle">Departure</p>
                <p className="text-base font-bold text-text">
                  {leg.departure.airport.iataCode} — {leg.departure.airport.name}
                </p>
                <p className="text-sm font-semibold text-primary">
                  {leg.departure.localTime}{' '}
                  <span className="text-xs font-normal text-text-muted">
                    ({leg.departure.airport.timezone}, {leg.departure.utcOffset})
                  </span>
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-semibold uppercase text-text-subtle">Arrival</p>
                <p className="text-base font-bold text-text">
                  {leg.arrival.airport.iataCode} — {leg.arrival.airport.name}
                </p>
                <p className="text-sm font-semibold text-primary">
                  {leg.arrival.localTime}{' '}
                  <span className="text-xs font-normal text-text-muted">
                    ({leg.arrival.airport.timezone}, {leg.arrival.utcOffset})
                  </span>
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Passengers & Ticket Numbers */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
          Passengers & Ticket Numbers
        </h3>
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-muted/60 text-xs text-text-muted">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">Passenger</th>
                <th className="px-3.5 py-2.5 font-semibold">Type</th>
                <th className="px-3.5 py-2.5 font-semibold">Passport</th>
                <th className="px-3.5 py-2.5 font-semibold">E-Ticket #</th>
                <th className="px-3.5 py-2.5 font-semibold">Seats</th>
                <th className="px-3.5 py-2.5 font-semibold">Extra Bags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-surface">
              {ticket.passengers.map((p, idx) => (
                <tr key={`${p.eTicketNumber ?? idx}-${idx}`}>
                  <td className="px-3.5 py-2.5 font-medium text-text">
                    {p.firstName} {p.lastName}
                  </td>
                  <td className="px-3.5 py-2.5 text-text-muted">{p.type}</td>
                  <td className="px-3.5 py-2.5 font-mono text-xs text-text-muted">
                    {p.passportNumber}
                  </td>
                  <td className="px-3.5 py-2.5 font-mono text-xs font-semibold text-primary">
                    {p.eTicketNumber || 'Pending'}
                  </td>
                  <td className="px-3.5 py-2.5 font-mono text-xs text-text">
                    {p.seatAssignments.length > 0 ? p.seatAssignments.join(', ') : 'Unassigned'}
                  </td>
                  <td className="px-3.5 py-2.5 text-text-muted">{p.extraBaggageCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {ticket.totalPrice !== null && (
        <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
          <span className="text-text-muted">Total Paid</span>
          <span className="text-base font-bold text-text">
            {formatMoney(ticket.totalPrice, ticket.currency)}
          </span>
        </div>
      )}
    </Card>
  );
}
