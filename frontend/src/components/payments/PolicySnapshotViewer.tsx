'use client';

import * as React from 'react';
import { Clock, FileText, Luggage, ShieldAlert } from 'lucide-react';
import { BookingType } from '@/types/enums';

interface PolicyTier {
  daysBeforeDeparture?: number;
  daysBeforeCheckIn?: number;
  refundPercentage?: number;
}

interface FlightLegPolicy {
  flightNumber?: string;
  airlineName?: string;
  airlineIataCode?: string;
  baggage?: {
    carryOnIncluded?: number;
    carryOnMaxWeightKg?: number;
    checkedBagsIncluded?: number;
    checkedBagMaxWeightKg?: number;
    extraBagFee?: number;
    currency?: string;
  };
  cancellationTiers?: PolicyTier[];
}

export interface PolicySnapshotViewerProps {
  bookingType: BookingType;
  policies: Record<string, unknown> | null | undefined;
}

function asArray<T>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

export function PolicySnapshotViewer({ bookingType, policies }: PolicySnapshotViewerProps) {
  if (!policies || Object.keys(policies).length === 0) {
    return (
      <p className="text-sm text-text-muted">
        No provider policies were recorded on this booking snapshot.
      </p>
    );
  }

  if (bookingType === BookingType.FLIGHT) {
    const legs = asArray<FlightLegPolicy>(policies.legs);
    if (legs.length > 0) {
      return (
        <div className="space-y-4">
          {legs.map((leg, idx) => {
            const tiers = asArray<PolicyTier>(leg.cancellationTiers);
            const bag = leg.baggage;
            return (
              <div
                key={`${leg.flightNumber ?? idx}-${idx}`}
                className="rounded-xl border border-border bg-bg p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-text">
                    Leg {idx + 1}
                    {leg.airlineName ? ` — ${leg.airlineName}` : ''}
                    {leg.flightNumber ? ` (${leg.flightNumber})` : ''}
                  </h4>
                </div>

                {bag && (
                  <div className="rounded-lg border border-border bg-surface p-3 text-xs text-text-muted space-y-1">
                    <p className="flex items-center gap-1.5 font-semibold text-text">
                      <Luggage className="h-3.5 w-3.5 text-primary" />
                      Baggage Allowance
                    </p>
                    <p>
                      Carry-on: {bag.carryOnIncluded ?? 1} item(s)
                      {bag.carryOnMaxWeightKg ? ` (up to ${bag.carryOnMaxWeightKg} kg)` : ''}
                    </p>
                    <p>
                      Checked bags: {bag.checkedBagsIncluded ?? 0} included
                      {bag.checkedBagMaxWeightKg ? ` (max ${bag.checkedBagMaxWeightKg} kg each)` : ''}
                      {typeof bag.extraBagFee === 'number'
                        ? ` • Extra bag fee: ${bag.currency || 'USD'} ${bag.extraBagFee.toFixed(2)}`
                        : ''}
                    </p>
                  </div>
                )}

                <div className="space-y-1.5 text-xs">
                  <p className="flex items-center gap-1.5 font-semibold text-text">
                    <ShieldAlert className="h-3.5 w-3.5 text-accent" />
                    Cancellation & Refund Tiers
                  </p>
                  {tiers.length > 0 ? (
                    <ul className="space-y-1 text-text-muted">
                      {tiers.map((tier, tIdx) => (
                        <li key={tIdx} className="flex items-center justify-between gap-2">
                          <span>
                            {tier.daysBeforeDeparture ?? 0}+ days before departure
                          </span>
                          <span className="font-semibold text-text">
                            {tier.refundPercentage ?? 0}% refund
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-text-muted">Non-refundable (0% refund upon cancellation).</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      );
    }
  }

  if (bookingType === BookingType.HOTEL) {
    const checkInTime = typeof policies.checkInTime === 'string' ? policies.checkInTime : null;
    const checkOutTime = typeof policies.checkOutTime === 'string' ? policies.checkOutTime : null;
    const cancellationPolicy = asRecord(policies.cancellationPolicy);
    const tiers = asArray<PolicyTier>(
      policies.cancellationTiers ?? cancellationPolicy?.tiers,
    );
    const houseRules = typeof policies.houseRules === 'string' ? policies.houseRules : null;

    return (
      <div className="space-y-4">
        {(checkInTime || checkOutTime) && (
          <div className="rounded-lg border border-border bg-bg p-3.5 text-sm">
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-text">
              <Clock className="h-3.5 w-3.5 text-primary" />
              Check-in & Check-out Hours
            </p>
            <div className="flex flex-wrap gap-6 text-xs text-text-muted">
              {checkInTime && (
                <span>
                  Check-in: <strong className="text-text">{checkInTime}</strong>
                </span>
              )}
              {checkOutTime && (
                <span>
                  Check-out: <strong className="text-text">{checkOutTime}</strong>
                </span>
              )}
            </div>
          </div>
        )}

        <div className="rounded-lg border border-border bg-bg p-3.5 text-xs space-y-2">
          <p className="flex items-center gap-1.5 font-semibold text-text">
            <ShieldAlert className="h-3.5 w-3.5 text-accent" />
            Hotel Cancellation & Refund Tiers
          </p>
          {tiers.length > 0 ? (
            <ul className="space-y-1 text-text-muted">
              {tiers.map((tier, idx) => (
                <li key={idx} className="flex items-center justify-between gap-2">
                  <span>{tier.daysBeforeCheckIn ?? 0}+ days before check-in</span>
                  <span className="font-semibold text-text">
                    {tier.refundPercentage ?? 0}% refund
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-text-muted">Non-refundable (0% refund upon cancellation).</p>
          )}
        </div>

        {houseRules && (
          <div className="rounded-lg border border-border bg-bg p-3.5 text-xs space-y-1">
            <p className="flex items-center gap-1.5 font-semibold text-text">
              <FileText className="h-3.5 w-3.5 text-primary" />
              Property Rules
            </p>
            <p className="whitespace-pre-line text-text-muted">{houseRules}</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <pre className="overflow-x-auto rounded-lg border border-border bg-bg p-3 text-xs text-text-muted">
      {JSON.stringify(policies, null, 2)}
    </pre>
  );
}
