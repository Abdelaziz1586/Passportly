'use client';

import Image from 'next/image';
import Link from 'next/link';
import * as React from 'react';
import {
  ImagePlus,
  Luggage,
  Plane,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  ErrorBanner,
  Input,
  Select,
  useToast,
} from '@/components/ui';
import { useCountries } from '@/hooks/useReferenceData';
import {
  airlineProfileApi,
  validateAirlineLogoFile,
  type ManagedAirlineProfile,
} from '@/lib/api/airline-profile';
import { getErrorMessage, resolveAssetUrl } from '@/lib/api/client';

interface TierRow {
  key: string;
  daysBeforeDeparture: string;
  refundPercentage: string;
}

interface AirlineProfileEditorProps {
  initialAirline: ManagedAirlineProfile;
}

export function AirlineProfileEditor({ initialAirline }: AirlineProfileEditorProps) {
  const { toast } = useToast();
  const { currencies } = useCountries(250);

  const [ready, setReady] = React.useState(false);
  React.useEffect(() => setReady(true), []);

  const [airline, setAirline] = React.useState<ManagedAirlineProfile>(initialAirline);

  // Profile form state
  const [name, setName] = React.useState(initialAirline.name);
  const [iataCode, setIataCode] = React.useState(initialAirline.iataCode);
  const [logoFile, setLogoFile] = React.useState<File | null>(null);
  const [logoPreview, setLogoPreview] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Baggage policy form state
  const [baggage, setBaggage] = React.useState({
    carryOnBagsIncluded: String(initialAirline.baggagePolicy?.carryOnBagsIncluded ?? 1),
    carryOnMaxWeightKg: String(initialAirline.baggagePolicy?.carryOnMaxWeightKg ?? 7),
    checkedBagsIncluded: String(initialAirline.baggagePolicy?.checkedBagsIncluded ?? 1),
    checkedBagMaxWeightKg: String(initialAirline.baggagePolicy?.checkedBagMaxWeightKg ?? 23),
    extraBagFee: String(initialAirline.baggagePolicy?.extraBagFee ?? 50),
    maxExtraBagsPerPassenger: String(
      initialAirline.baggagePolicy?.maxExtraBagsPerPassenger ?? 2,
    ),
    overweightFeePerKg:
      initialAirline.baggagePolicy?.overweightFeePerKg !== undefined
        ? String(initialAirline.baggagePolicy.overweightFeePerKg)
        : '',
    currency: (initialAirline.baggagePolicy?.currency || 'USD').toUpperCase(),
  });

  // Cancellation policy tiers state
  const tierCounterRef = React.useRef(0);
  const [tiers, setTiers] = React.useState<TierRow[]>(() =>
    (initialAirline.cancellationPolicy?.tiers ?? []).map((tier, index) => ({
      key: `tier-${index}`,
      daysBeforeDeparture: String(tier.daysBeforeDeparture),
      refundPercentage: String(tier.refundPercentage),
    })),
  );
  const [confirmEmptyTiersOpen, setConfirmEmptyTiersOpen] = React.useState(false);

  const [savingSection, setSavingSection] = React.useState<
    'profile' | 'baggage' | 'cancellation' | null
  >(null);
  const [formError, setFormError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!logoFile) {
      setLogoPreview(null);
      return;
    }
    const objectUrl = URL.createObjectURL(logoFile);
    setLogoPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [logoFile]);

  const handleSelectLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validationError = validateAirlineLogoFile(file);
    if (validationError) {
      setFormError(validationError);
      e.target.value = '';
      return;
    }
    setFormError(null);
    setLogoFile(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingSection) return;
    setFormError(null);

    const trimmedName = name.trim();
    const normalizedIata = iataCode.trim().toUpperCase();
    if (!trimmedName) {
      setFormError('Airline name is required.');
      return;
    }
    if (!/^[A-Z0-9]{2}$/.test(normalizedIata)) {
      setFormError('IATA code must be exactly 2 alphanumeric characters (e.g. MS).');
      return;
    }
    if (logoFile) {
      const fileError = validateAirlineLogoFile(logoFile);
      if (fileError) {
        setFormError(fileError);
        return;
      }
    }

    setSavingSection('profile');
    try {
      const updated = await airlineProfileApi.updateProfile(airline.id, {
        name: trimmedName,
        iataCode: normalizedIata,
        logo: logoFile,
      });
      setAirline(updated);
      setName(updated.name);
      setIataCode(updated.iataCode);
      setLogoFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      toast({
        variant: 'success',
        title: 'Airline profile updated',
        description: `${updated.name} (${updated.iataCode}) has been saved.`,
      });
    } catch (error) {
      setFormError(getErrorMessage(error, 'Unable to update airline profile.'));
    } finally {
      setSavingSection(null);
    }
  };

  const handleSaveBaggage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingSection) return;
    setFormError(null);

    const carryOnBagsIncluded = Number(baggage.carryOnBagsIncluded);
    const carryOnMaxWeightKg = Number(baggage.carryOnMaxWeightKg);
    const checkedBagsIncluded = Number(baggage.checkedBagsIncluded);
    const checkedBagMaxWeightKg = Number(baggage.checkedBagMaxWeightKg);
    const extraBagFee = Number(baggage.extraBagFee);
    const maxExtraBagsPerPassenger = Number(baggage.maxExtraBagsPerPassenger);
    const overweightFeePerKg =
      baggage.overweightFeePerKg.trim() !== '' ? Number(baggage.overweightFeePerKg) : undefined;
    const currency = baggage.currency.trim().toUpperCase();

    if (!Number.isInteger(carryOnBagsIncluded) || carryOnBagsIncluded < 0) {
      setFormError('Carry-on bags included must be a whole number (0 or more).');
      return;
    }
    if (!Number.isFinite(carryOnMaxWeightKg) || carryOnMaxWeightKg <= 0) {
      setFormError('Carry-on max weight must be greater than 0 kg.');
      return;
    }
    if (!Number.isInteger(checkedBagsIncluded) || checkedBagsIncluded < 0) {
      setFormError('Checked bags included must be a whole number (0 or more).');
      return;
    }
    if (!Number.isFinite(checkedBagMaxWeightKg) || checkedBagMaxWeightKg <= 0) {
      setFormError('Checked bag max weight must be greater than 0 kg.');
      return;
    }
    if (!Number.isFinite(extraBagFee) || extraBagFee <= 0) {
      setFormError('Extra bag fee must be greater than 0.');
      return;
    }
    if (!Number.isInteger(maxExtraBagsPerPassenger) || maxExtraBagsPerPassenger < 0) {
      setFormError('Max extra bags per passenger must be a whole number (0 or more).');
      return;
    }
    if (
      overweightFeePerKg !== undefined &&
      (!Number.isFinite(overweightFeePerKg) || overweightFeePerKg < 0)
    ) {
      setFormError('Overweight fee per kg must be 0 or greater.');
      return;
    }
    if (!/^[A-Z]{3}$/.test(currency)) {
      setFormError('Select a valid 3-letter currency code.');
      return;
    }

    setSavingSection('baggage');
    try {
      const updated = await airlineProfileApi.updateBaggagePolicy(airline.id, {
        carryOnBagsIncluded,
        carryOnMaxWeightKg,
        checkedBagsIncluded,
        checkedBagMaxWeightKg,
        extraBagFee,
        maxExtraBagsPerPassenger,
        overweightFeePerKg,
        currency,
      });
      setAirline(updated);
      toast({
        variant: 'success',
        title: 'Baggage policy updated',
        description: 'Baggage allowances and fees saved for future bookings.',
      });
    } catch (error) {
      setFormError(getErrorMessage(error, 'Unable to update baggage policy.'));
    } finally {
      setSavingSection(null);
    }
  };

  const addTier = () => {
    tierCounterRef.current += 1;
    setTiers((prev) => [
      ...prev,
      {
        key: `new-tier-${tierCounterRef.current}`,
        daysBeforeDeparture: '7',
        refundPercentage: '50',
      },
    ]);
  };

  const removeTier = (key: string) => {
    setTiers((prev) => prev.filter((item) => item.key !== key));
  };

  const parseValidatedTiers = (): Array<{
    daysBeforeDeparture: number;
    refundPercentage: number;
  }> | null => {
    const parsed: Array<{ daysBeforeDeparture: number; refundPercentage: number }> = [];
    const seenDays = new Set<number>();

    for (const row of tiers) {
      const days = Number(row.daysBeforeDeparture);
      const refund = Number(row.refundPercentage);
      if (!Number.isInteger(days) || days < 0) {
        setFormError('Days before departure must be a whole number (0 or more).');
        return null;
      }
      if (!Number.isFinite(refund) || refund < 0 || refund > 100) {
        setFormError('Refund percentage must be between 0 and 100.');
        return null;
      }
      if (seenDays.has(days)) {
        setFormError(`Duplicate cancellation threshold for ${days} days before departure.`);
        return null;
      }
      seenDays.add(days);
      parsed.push({ daysBeforeDeparture: days, refundPercentage: refund });
    }

    return parsed.sort((a, b) => a.daysBeforeDeparture - b.daysBeforeDeparture);
  };

  const commitCancellationTiers = async (
    validatedTiers: Array<{ daysBeforeDeparture: number; refundPercentage: number }>,
  ) => {
    setSavingSection('cancellation');
    try {
      const updated = await airlineProfileApi.updateCancellationPolicy(airline.id, {
        tiers: validatedTiers,
      });
      setAirline(updated);
      setTiers(
        (updated.cancellationPolicy?.tiers ?? []).map((tier, index) => ({
          key: `saved-tier-${index}`,
          daysBeforeDeparture: String(tier.daysBeforeDeparture),
          refundPercentage: String(tier.refundPercentage),
        })),
      );
      toast({
        variant: 'success',
        title: 'Cancellation policy updated',
        description:
          validatedTiers.length === 0
            ? 'All cancellation tiers cleared (0% refund on traveler cancellation).'
            : `${validatedTiers.length} refund tier${validatedTiers.length === 1 ? '' : 's'} saved.`,
      });
    } catch (error) {
      setFormError(getErrorMessage(error, 'Unable to update cancellation policy.'));
    } finally {
      setSavingSection(null);
      setConfirmEmptyTiersOpen(false);
    }
  };

  const handleSaveCancellation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingSection) return;
    setFormError(null);

    const validated = parseValidatedTiers();
    if (!validated) return;

    if (validated.length === 0) {
      setConfirmEmptyTiersOpen(true);
      return;
    }

    await commitCancellationTiers(validated);
  };

  const currentLogoSrc = logoPreview ?? resolveAssetUrl(airline.logoUrl);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl border border-primary/15 bg-primary-soft p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">Airline Moderator Portal</Badge>
            <Badge variant={airline.isActive ? 'success' : 'danger'}>
              {airline.isActive ? 'Active Provider' : 'Deactivated'}
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
            {airline.name} ({airline.iataCode})
          </h1>
          <p className="text-sm text-text-muted">
            Manage your airline identity, default baggage allowances, and tiered cancellation refund
            rules.
          </p>
        </div>

        <Link href="/moderator/airline/flights">
          <Button variant="primary">
            <Plane className="h-4 w-4" />
            Manage Flights & Cabins
          </Button>
        </Link>
      </header>

      {!airline.isActive && (
        <Alert variant="warning" title="Airline deactivated by administrator">
          Your airline is currently hidden from public flight search and new bookings. Existing
          confirmed bookings remain valid.
        </Alert>
      )}

      {formError && <ErrorBanner message={formError} />}

      {/* 1. Airline Profile & Logo */}
      <form onSubmit={handleSaveProfile}>
        <fieldset disabled={!ready} className="min-w-0">
          <Card className="space-y-5">
            <CardHeader className="mb-0">
              <CardTitle>Airline Identity & Logo</CardTitle>
              <CardDescription>
                Update your airline display name, 2-character IATA code, and optional JPG/PNG logo
                (max 5 MB).
              </CardDescription>
            </CardHeader>

            <div className="grid gap-5 md:grid-cols-[auto_1fr]">
              <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-surface-muted p-4">
                {currentLogoSrc ? (
                  <Image
                    src={currentLogoSrc}
                    alt={`${airline.name} logo`}
                    width={88}
                    height={88}
                    className="h-22 w-22 rounded-xl border border-border bg-surface object-contain p-2"
                  />
                ) : (
                  <div className="flex h-22 w-22 items-center justify-center rounded-xl bg-primary-soft text-xl font-bold text-primary">
                    {airline.iataCode}
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={handleSelectLogo}
                  className="hidden"
                  id="airline-logo-upload"
                />
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <ImagePlus className="h-4 w-4" />
                    {logoFile ? 'Change File' : 'Upload Logo'}
                  </Button>
                  {logoFile && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setLogoFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                    >
                      Clear
                    </Button>
                  )}
                </div>
                {logoFile && (
                  <p className="max-w-44 truncate text-xs text-text-subtle">{logoFile.name}</p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Airline Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <Input
                  label="IATA Code (2 chars)"
                  maxLength={2}
                  value={iataCode}
                  onChange={(e) => setIataCode(e.target.value.toUpperCase())}
                  required
                />
                {airline.icaoCode && (
                  <Input label="ICAO Code" value={airline.icaoCode} disabled />
                )}
              </div>
            </div>

            <div className="flex justify-end border-t border-border pt-4">
              <Button
                type="submit"
                variant="primary"
                isLoading={savingSection === 'profile'}
                disabled={savingSection !== null && savingSection !== 'profile'}
              >
                <Save className="h-4 w-4" />
                Save Airline Profile
              </Button>
            </div>
          </Card>
        </fieldset>
      </form>

      {/* 2. Baggage Policy */}
      <form onSubmit={handleSaveBaggage}>
        <fieldset disabled={!ready} className="min-w-0">
          <Card className="space-y-5">
            <CardHeader className="mb-0">
              <div className="flex items-center gap-2">
                <Luggage className="h-5 w-5 text-primary" />
                <CardTitle>Baggage Policy</CardTitle>
              </div>
              <CardDescription>
                Define default carry-on, checked baggage, extra bag fees, and currency for your
                flights.
              </CardDescription>
            </CardHeader>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                label="Carry-on Bags Included"
                type="number"
                min={0}
                value={baggage.carryOnBagsIncluded}
                onChange={(e) =>
                  setBaggage((p) => ({ ...p, carryOnBagsIncluded: e.target.value }))
                }
                required
              />
              <Input
                label="Carry-on Max Weight (kg)"
                type="number"
                min={1}
                step="any"
                value={baggage.carryOnMaxWeightKg}
                onChange={(e) =>
                  setBaggage((p) => ({ ...p, carryOnMaxWeightKg: e.target.value }))
                }
                required
              />
              <Input
                label="Checked Bags Included"
                type="number"
                min={0}
                value={baggage.checkedBagsIncluded}
                onChange={(e) =>
                  setBaggage((p) => ({ ...p, checkedBagsIncluded: e.target.value }))
                }
                required
              />
              <Input
                label="Checked Bag Max Weight (kg)"
                type="number"
                min={1}
                step="any"
                value={baggage.checkedBagMaxWeightKg}
                onChange={(e) =>
                  setBaggage((p) => ({ ...p, checkedBagMaxWeightKg: e.target.value }))
                }
                required
              />
              <Input
                label="Extra Bag Fee"
                type="number"
                min={0.01}
                step="any"
                value={baggage.extraBagFee}
                onChange={(e) => setBaggage((p) => ({ ...p, extraBagFee: e.target.value }))}
                required
              />
              <Input
                label="Max Extra Bags / Passenger"
                type="number"
                min={0}
                value={baggage.maxExtraBagsPerPassenger}
                onChange={(e) =>
                  setBaggage((p) => ({ ...p, maxExtraBagsPerPassenger: e.target.value }))
                }
                required
              />
              <Input
                label="Overweight Fee / kg (optional)"
                type="number"
                min={0}
                step="any"
                value={baggage.overweightFeePerKg}
                onChange={(e) =>
                  setBaggage((p) => ({ ...p, overweightFeePerKg: e.target.value }))
                }
              />
              <Select
                label="Policy Currency"
                value={baggage.currency}
                onChange={(e) => setBaggage((p) => ({ ...p, currency: e.target.value }))}
                options={currencies.map((code) => ({ value: code, label: code }))}
              />
            </div>

            <div className="flex justify-end border-t border-border pt-4">
              <Button
                type="submit"
                variant="primary"
                isLoading={savingSection === 'baggage'}
                disabled={savingSection !== null && savingSection !== 'baggage'}
              >
                <Save className="h-4 w-4" />
                Save Baggage Policy
              </Button>
            </div>
          </Card>
        </fieldset>
      </form>

      {/* 3. Cancellation Policy */}
      <form onSubmit={handleSaveCancellation}>
        <fieldset disabled={!ready} className="min-w-0">
          <Card className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <CardHeader className="mb-0">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  <CardTitle>Cancellation & Refund Tiers</CardTitle>
                </div>
                <CardDescription>
                  Each tier defines the refund percentage when a traveler cancels at least N days
                  before departure. Bookings snapshot these tiers at checkout.
                </CardDescription>
              </CardHeader>
              <Button type="button" variant="outline" size="sm" onClick={addTier}>
                <Plus className="h-4 w-4" />
                Add Tier
              </Button>
            </div>

            {tiers.length === 0 ? (
              <Alert variant="warning" title="No refund tiers configured">
                With zero tiers, traveler cancellations receive a 0% refund. Click &quot;Add
                Tier&quot; to offer partial or full refunds.
              </Alert>
            ) : (
              <div className="space-y-3">
                {tiers.map((row, index) => (
                  <div
                    key={row.key}
                    className="grid items-end gap-3 rounded-xl border border-border bg-surface-muted p-3 sm:grid-cols-[1fr_1fr_auto]"
                  >
                    <Input
                      label={`Tier ${index + 1}: Days Before Departure`}
                      type="number"
                      min={0}
                      value={row.daysBeforeDeparture}
                      onChange={(e) =>
                        setTiers((prev) =>
                          prev.map((item) =>
                            item.key === row.key
                              ? { ...item, daysBeforeDeparture: e.target.value }
                              : item,
                          ),
                        )
                      }
                      required
                    />
                    <Input
                      label="Refund Percentage (%)"
                      type="number"
                      min={0}
                      max={100}
                      step="any"
                      value={row.refundPercentage}
                      onChange={(e) =>
                        setTiers((prev) =>
                          prev.map((item) =>
                            item.key === row.key
                              ? { ...item, refundPercentage: e.target.value }
                              : item,
                          ),
                        )
                      }
                      required
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeTier(row.key)}
                      aria-label={`Remove tier ${index + 1}`}
                      className="text-danger hover:bg-danger-soft"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end border-t border-border pt-4">
              <Button
                type="submit"
                variant="primary"
                isLoading={savingSection === 'cancellation'}
                disabled={savingSection !== null && savingSection !== 'cancellation'}
              >
                <Save className="h-4 w-4" />
                Save Cancellation Policy
              </Button>
            </div>
          </Card>
        </fieldset>
      </form>

      <ConfirmDialog
        open={confirmEmptyTiersOpen}
        onClose={() => setConfirmEmptyTiersOpen(false)}
        onConfirm={() => commitCancellationTiers([])}
        title="Save non-refundable policy?"
        description="You removed all cancellation tiers. New flight bookings will receive a 0% refund on traveler-initiated cancellations."
        confirmLabel="Save 0% Refund Policy"
        variant="danger"
        isLoading={savingSection === 'cancellation'}
      />
    </div>
  );
}
