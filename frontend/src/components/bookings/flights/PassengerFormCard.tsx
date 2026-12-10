'use client';

import * as React from 'react';
import { Luggage, User } from 'lucide-react';
import { Badge, Card, Input, Select } from '@/components/ui';
import type { PassengerGender } from '@/lib/api/bookings';
import { PassengerType } from '@/types/enums';

export interface PassengerFormValues {
  firstName: string;
  lastName: string;
  type: PassengerType;
  dateOfBirth: string;
  gender: PassengerGender;
  passportNumber: string;
  passportExpiry: string;
  nationality: string;
  extraBaggageCount: string;
  extraBaggageWeightKg: string;
}

export interface PassengerFormCardProps {
  index: number;
  values: PassengerFormValues;
  errors?: Partial<Record<keyof PassengerFormValues, string>>;
  maxBagWeightKg?: number;
  extraBagFee?: number;
  currency?: string;
  legCount: number;
  disabled?: boolean;
  onChange: (index: number, field: keyof PassengerFormValues, value: string) => void;
}

const GENDER_OPTIONS = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
];

function getPassengerTypeLabel(type: PassengerType): string {
  switch (type) {
    case PassengerType.ADULT:
      return 'Adult (12+ yrs)';
    case PassengerType.CHILD:
      return 'Child (2–11 yrs)';
    case PassengerType.INFANT:
      return 'Infant (Under 2 yrs)';
  }
}

export function PassengerFormCard({
  index,
  values,
  errors,
  maxBagWeightKg,
  extraBagFee,
  currency = 'USD',
  legCount,
  disabled = false,
  onChange,
}: PassengerFormCardProps) {
  const isInfant = values.type === PassengerType.INFANT;
  const extraCount = Number(values.extraBaggageCount) || 0;

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <User className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-text">Passenger {index + 1}</h3>
            <p className="text-xs text-text-muted">Enter details exactly as shown on the passport</p>
          </div>
        </div>
        <Badge variant={isInfant ? 'accent' : 'primary'}>
          {getPassengerTypeLabel(values.type)}
        </Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="First Name"
          required
          disabled={disabled}
          placeholder="Layla"
          value={values.firstName}
          error={errors?.firstName}
          onChange={(e) => onChange(index, 'firstName', e.target.value)}
        />
        <Input
          label="Last Name"
          required
          disabled={disabled}
          placeholder="Hassan"
          value={values.lastName}
          error={errors?.lastName}
          onChange={(e) => onChange(index, 'lastName', e.target.value)}
        />
        <Input
          label="Date of Birth"
          type="date"
          required
          disabled={disabled}
          value={values.dateOfBirth}
          error={errors?.dateOfBirth}
          hint={
            values.type === PassengerType.ADULT
              ? 'Must be 12+ on outbound departure date'
              : values.type === PassengerType.CHILD
                ? 'Must be 2–11 on outbound departure date'
                : 'Must be under 2 on outbound departure date'
          }
          onChange={(e) => onChange(index, 'dateOfBirth', e.target.value)}
        />
        <Select
          label="Gender"
          required
          disabled={disabled}
          options={GENDER_OPTIONS}
          value={values.gender}
          error={errors?.gender}
          onChange={(e) => onChange(index, 'gender', e.target.value)}
        />
        <Input
          label="Passport Number"
          required
          disabled={disabled}
          placeholder="A1234567"
          value={values.passportNumber}
          error={errors?.passportNumber}
          hint="5–20 letters or digits. Masked after submission."
          onChange={(e) => onChange(index, 'passportNumber', e.target.value.toUpperCase())}
        />
        <Input
          label="Passport Expiry"
          type="date"
          required
          disabled={disabled}
          value={values.passportExpiry}
          error={errors?.passportExpiry}
          hint="Must be valid past the final flight arrival date"
          onChange={(e) => onChange(index, 'passportExpiry', e.target.value)}
        />
        <Input
          label="Nationality (Country Code)"
          required
          disabled={disabled}
          placeholder="EG"
          maxLength={3}
          value={values.nationality}
          error={errors?.nationality}
          hint="2- or 3-letter ISO code (e.g., EG, US, GB)"
          onChange={(e) => onChange(index, 'nationality', e.target.value.toUpperCase())}
        />
      </div>

      <div className="rounded-lg border border-border bg-surface-muted/40 p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-text">
          <Luggage className="h-4 w-4 text-primary" />
          Extra Checked Baggage
        </div>
        {isInfant ? (
          <p className="text-xs text-text-muted">
            Infants travel without a separate seat and cannot add extra checked bags.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Extra Checked Bags"
              type="number"
              min={0}
              max={10}
              disabled={disabled}
              value={values.extraBaggageCount}
              error={errors?.extraBaggageCount}
              hint={
                typeof extraBagFee === 'number'
                  ? `${currency} ${extraBagFee.toFixed(2)} per bag × ${legCount} leg${legCount > 1 ? 's' : ''}`
                  : 'Charged per leg according to airline baggage policy'
              }
              onChange={(e) => onChange(index, 'extraBaggageCount', e.target.value)}
            />
            <Input
              label="Weight per Extra Bag (kg)"
              type="number"
              min={1}
              max={maxBagWeightKg ?? 50}
              step="0.5"
              disabled={disabled || extraCount <= 0}
              placeholder={maxBagWeightKg ? `Max ${maxBagWeightKg} kg` : 'Optional'}
              value={extraCount > 0 ? values.extraBaggageWeightKg : ''}
              error={errors?.extraBaggageWeightKg}
              hint={
                maxBagWeightKg
                  ? `Optional; must not exceed ${maxBagWeightKg} kg per bag`
                  : 'Optional when adding extra bags'
              }
              onChange={(e) => onChange(index, 'extraBaggageWeightKg', e.target.value)}
            />
          </div>
        )}
      </div>
    </Card>
  );
}
