'use client';

import * as React from 'react';
import { Clock, FileText, Luggage, ShieldAlert } from 'lucide-react';
import { BookingType } from '@/types/enums';

interface PolicyTier {
  daysBeforeDeparture?: number;
  daysBeforeCheckIn?: number;
  refundPercentage?: number;
}

interface FlightLegBaggageSnapshot {
  carryOnBagsIncluded?: number;
  carryOnIncluded?: number;
  carryOnMaxWeightKg?: number;
  carryOnMaxDimensions?: string | null;
  checkedBagsIncluded?: number;
  checkedBagMaxWeightKg?: number;
  extraBagFee?: number;
  overweightFeePerKg?: number;
  currency?: string;
  notes?: string | null;
}

interface FlightLegCancellationSnapshot {
  allowCancellation?: boolean;
  tiers?: PolicyTier[];
  freeCancellationHoursBeforeDeparture?: number;
  cancellationFeePercentage?: number;
  fixedCancellationFee?: number;
  refundPercentageAfterCutoff?: number;
  currency?: string;
  termsText?: string | null;
}

interface FlightLegPolicy {
  flightId?: string;
  flightNumber?: string;
  airlineName?: string;
  airlineIataCode?: string;
  cabinClass?: string;
  baggagePolicy?: FlightLegBaggageSnapshot;
  baggage?: FlightLegBaggageSnapshot;
  cancellationPolicy?: FlightLegCancellationSnapshot;
  cancellationTiers?: PolicyTier[];
}

function formatCabinBadge(cabin?: string): string | null {
  if (!cabin) return null;
  return cabin
    .toLowerCase()
    .split('_')
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
    .join(' ');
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
            const cancellationPolicy = leg.cancellationPolicy;
            const tiers = asArray<PolicyTier>(
              cancellationPolicy?.tiers ?? leg.cancellationTiers,
            );
            const bag = leg.baggagePolicy ?? leg.baggage;
            const carryOnCount = bag?.carryOnBagsIncluded ?? bag?.carryOnIncluded ?? 1;
            const checkedCount = bag?.checkedBagsIncluded ?? 0;
            const cabinLabel = formatCabinBadge(leg.cabinClass);
            const allowCancellation = cancellationPolicy?.allowCancellation ?? true;
            const termsText = cancellationPolicy?.termsText ?? null;

            return (
              <div
                key={`${leg.flightNumber ?? leg.flightId ?? idx}-${idx}`}
                className="rounded-xl border border-border bg-bg p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-text">
                    Leg {idx + 1}
                    {leg.airlineName ? ` — ${leg.airlineName}` : ''}
                    {leg.flightNumber ? ` (${leg.flightNumber})` : ''}
                  </h4>
                  {cabinLabel && (
                    <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-medium text-text-muted">
                      {cabinLabel}
                    </span>
                  )}
                </div>

                {bag && (
                  <div className="rounded-lg border border-border bg-surface p-3 text-xs text-text-muted space-y-1">
                    <p className="flex items-center gap-1.5 font-semibold text-text">
                      <Luggage className="h-3.5 w-3.5 text-primary" />
                      Baggage Allowance
                    </p>
                    <p>
                      Carry-on: {carryOnCount} {carryOnCount === 1 ? 'bag' : 'bags'}
                      {bag.carryOnMaxWeightKg ? ` (up to ${bag.carryOnMaxWeightKg} kg)` : ''}
                      {bag.carryOnMaxDimensions ? ` • Max ${bag.carryOnMaxDimensions}` : ''}
                    </p>
                    <p>
                      Checked bags: {checkedCount} included
                      {bag.checkedBagMaxWeightKg ? ` (max ${bag.checkedBagMaxWeightKg} kg each)` : ''}
                      {typeof bag.extraBagFee === 'number'
                        ? ` • Extra bag fee: ${bag.currency || 'USD'} ${bag.extraBagFee.toFixed(2)}`
                        : ''}
                      {typeof bag.overweightFeePerKg === 'number' && bag.overweightFeePerKg > 0
                        ? ` • Overweight: ${bag.currency || 'USD'} ${bag.overweightFeePerKg.toFixed(2)}/kg`
                        : ''}
                    </p>
                    {bag.notes && <p className="pt-1 text-text-subtle">{bag.notes}</p>}
                  </div>
                )}

                <div className="space-y-1.5 text-xs">
                  <p className="flex items-center gap-1.5 font-semibold text-text">
                    <ShieldAlert className="h-3.5 w-3.5 text-accent" />
                    Cancellation & Refund Tiers
                  </p>
                  {!allowCancellation ? (
                    <p className="text-text-muted">
                      Cancellations are not permitted for this fare (non-refundable).
                    </p>
                  ) : tiers.length > 0 ? (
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
                  {termsText && (
                    <p className="pt-1 whitespace-pre-line text-text-subtle">{termsText}</p>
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
    const allowCancellation =
      typeof cancellationPolicy?.allowCancellation === 'boolean'
        ? cancellationPolicy.allowCancellation
        : true;
    const tiers = asArray<PolicyTier>(
      policies.cancellationTiers ?? cancellationPolicy?.tiers,
    );
    const houseRules =
      typeof policies.houseRules === 'string'
        ? policies.houseRules
        : typeof cancellationPolicy?.termsText === 'string'
          ? cancellationPolicy.termsText
          : null;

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
          {!allowCancellation ? (
            <p className="text-text-muted">
              Cancellations are not permitted for this reservation (non-refundable).
            </p>
          ) : tiers.length > 0 ? (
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
              Property Rules & Terms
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
