"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Building2, ImagePlus, ShieldCheck } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Input,
  Select,
  Textarea,
  useToast,
} from "@/components/ui";
import { useCitySearch } from "@/hooks/useReferenceData";
import { getErrorMessage, resolveAssetUrl } from "@/lib/api/client";
import {
  hotelProfileApi as api,
  validateHotelImages,
  type ManagedHotelProfile,
  type ProfileImage,
  type ProfilePolicies,
} from "@/lib/api/hotel-profile";

export function HotelProfileEditor({
  initialHotel,
}: {
  initialHotel: ManagedHotelProfile;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [hotel, setHotel] = useState(initialHotel);
  const { toast } = useToast();
  const [profile, setProfile] = useState({
    name: hotel.name,
    address: hotel.address,
    description: hotel.description ?? "",
    city: hotel.city,
    starRating: String(hotel.starRating),
    amenities: hotel.amenities.join(", "),
    contactEmail: hotel.contactEmail ?? "",
    contactPhone: hotel.contactPhone ?? "",
    latitude: hotel.latitude === undefined ? "" : String(hotel.latitude),
    longitude: hotel.longitude === undefined ? "" : String(hotel.longitude),
  });
  const [cityName, setCityName] = useState(hotel.cityName ?? "");
  const [citySearch, setCitySearch] = useState("");
  const { cities, isLoading: searchingCities } = useCitySearch(
    citySearch,
    undefined,
    8,
  );
  const [policies, setPolicies] = useState<ProfilePolicies>(hotel.policies);
  const [tiers, setTiers] = useState(
    hotel.policies.cancellationTiers.map((tier, index) => ({
      key: `existing-${index}`,
      days: String(tier.daysBeforeCheckIn),
      refund: String(tier.refundPercentage),
    })),
  );
  const nextTier = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [removeImage, setRemoveImage] = useState<ProfileImage | null>(null);
  const [busy, setBusy] = useState<"profile" | "images" | "policies" | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    const amenities = [
      ...new Set(
        profile.amenities
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean),
      ),
    ];
    if (
      !profile.name.trim() ||
      profile.name.trim().length > 150 ||
      !profile.address.trim() ||
      profile.address.trim().length > 300 ||
      !/^[a-f\d]{24}$/i.test(profile.city) ||
      citySearch
    ) {
      setError(
        "Enter a hotel name and address, and select a city from the suggestions.",
      );
      return;
    }
    if (amenities.length > 50 || amenities.some((value) => value.length > 80)) {
      setError("Use at most 50 amenities, each up to 80 characters.");
      return;
    }
    for (const [key, max] of [
      ["latitude", 90],
      ["longitude", 180],
    ] as const)
      if (
        profile[key] &&
        (!Number.isFinite(Number(profile[key])) ||
          Math.abs(Number(profile[key])) > max)
      ) {
        setError(`Enter a valid ${key} between -${max} and ${max}.`);
        return;
      }
    setBusy("profile");
    try {
      const updated = await api.update(hotel._id, {
        name: profile.name.trim(),
        address: profile.address.trim(),
        description: profile.description.trim(),
        city: profile.city,
        starRating: Number(profile.starRating),
        amenities,
        ...(profile.contactEmail.trim()
          ? { contactEmail: profile.contactEmail.trim() }
          : {}),
        contactPhone: profile.contactPhone.trim(),
        ...(profile.latitude !== ""
          ? { latitude: Number(profile.latitude) }
          : {}),
        ...(profile.longitude !== ""
          ? { longitude: Number(profile.longitude) }
          : {}),
      });
      setHotel(updated);
      toast({ title: "Hotel profile saved", variant: "success" });
    } catch (err) {
      setError(getErrorMessage(err, "Unable to save the hotel profile."));
    } finally {
      setBusy(null);
    }
  }
  async function upload(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const validation = validateHotelImages(files, hotel.images.length);
    setError(validation);
    if (validation) return;
    setBusy("images");
    try {
      const updated = await api.upload(hotel._id, files);
      setHotel(updated);
      setFiles([]);
      if (fileInput.current) fileInput.current.value = "";
      toast({ title: "Hotel photos uploaded", variant: "success" });
    } catch (err) {
      setError(getErrorMessage(err, "Unable to upload hotel photos."));
    } finally {
      setBusy(null);
    }
  }
  async function removePhoto() {
    if (!removeImage || busy) return;
    setError(null);
    setBusy("images");
    try {
      const updated = await api.update(hotel._id, {
        images: hotel.images.filter(
          (photo) => photo.filename !== removeImage.filename,
        ),
      });
      setHotel(updated);
      setRemoveImage(null);
      toast({ title: "Photo removed", variant: "success" });
    } catch (err) {
      setRemoveImage(null);
      setError(getErrorMessage(err, "Unable to remove this photo."));
    } finally {
      setBusy(null);
    }
  }
  async function savePolicies(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    if (
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(policies.checkInTime) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(policies.checkOutTime)
    ) {
      setError("Enter valid 24-hour check-in and check-out times.");
      return;
    }
    if (
      tiers.length > 50 ||
      tiers.some(
        (tier) =>
          !/^\d+$/.test(tier.days) ||
          Number(tier.days) > 3650 ||
          !/^\d+(?:\.\d{1,2})?$/.test(tier.refund) ||
          Number(tier.refund) > 100,
      ) ||
      new Set(tiers.map((tier) => Number(tier.days))).size !== tiers.length
    ) {
      setError(
        "Use unique whole-day thresholds from 0–3650 and refund percentages from 0–100, with at most 2 decimals.",
      );
      return;
    }
    setBusy("policies");
    const body: ProfilePolicies = {
      checkInTime: policies.checkInTime,
      checkOutTime: policies.checkOutTime,
      allowCancellation: Boolean(policies.allowCancellation),
      cancellationTiers: tiers.map((tier) => ({
        daysBeforeCheckIn: Number(tier.days),
        refundPercentage: Number(tier.refund),
      })),
      childrenAllowed: Boolean(policies.childrenAllowed),
      petsAllowed: Boolean(policies.petsAllowed),
      smokingAllowed: Boolean(policies.smokingAllowed),
      termsText: policies.termsText?.trim() ?? "",
      ...(typeof policies.freeCancellationDaysBeforeCheckIn === "number"
        ? {
            freeCancellationDaysBeforeCheckIn:
              policies.freeCancellationDaysBeforeCheckIn,
          }
        : {}),
      ...(typeof policies.cancellationFeePercentage === "number"
        ? { cancellationFeePercentage: policies.cancellationFeePercentage }
        : {}),
      ...(typeof policies.noShowFeePercentage === "number"
        ? { noShowFeePercentage: policies.noShowFeePercentage }
        : {}),
    };
    try {
      const updated = await api.policies(hotel._id, body);
      setHotel(updated);
      setPolicies(updated.policies);
      setTiers(
        updated.policies.cancellationTiers.map((tier) => ({
          key: `synced-${nextTier.current++}`,
          days: String(tier.daysBeforeCheckIn),
          refund: String(tier.refundPercentage),
        })),
      );
      toast({ title: "Hotel policies saved", variant: "success" });
    } catch (err) {
      setError(getErrorMessage(err, "Unable to save hotel policies."));
    } finally {
      setBusy(null);
    }
  }
  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary">
            <ShieldCheck className="h-4 w-4" /> Assigned hotel workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-text">
            Your hotel, beautifully presented.
          </h1>
          <p className="mt-3 text-sm text-text-muted">
            Keep {hotel.name}&apos;s details, photos, and guest policies up to
            date.
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href={`/hotels/${hotel._id}`}
            className="text-sm font-medium text-primary hover:underline"
          >
            View public profile ↗
          </Link>
          <Link
            href={`/hotels/${hotel._id}/review`}
            className="text-sm font-medium text-primary hover:underline"
          >
            Respond to reviews
          </Link>
        </div>
      </header>
      <nav aria-label="Hotel workspace" className="flex flex-wrap gap-2">
        <Badge variant="primary">Profile & policies</Badge>
        {[
          ["Rooms", "/moderator/hotel/rooms"],
          ["Availability", "/moderator/hotel/availability"],
          ["Reservations", "/moderator/hotel/reservations"],
        ].map(([name, href]) => (
          <Link
            key={href}
            href={href}
            className="rounded-full border border-border px-3 py-1 text-sm text-text-muted hover:border-primary hover:text-primary"
          >
            {name}
          </Link>
        ))}
      </nav>
      <ErrorBanner message={error} />
      <Card>
        <h2 className="mb-5 flex items-center gap-2 text-xl font-bold text-text">
          <Building2 className="h-5 w-5 text-primary" /> Hotel profile
        </h2>
        <form onSubmit={saveProfile}>
          <fieldset disabled={!ready} className="min-w-0 w-full space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Hotel name"
                required
                maxLength={150}
                value={profile.name}
                onChange={(event) =>
                  setProfile((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
              />
              <Select
                label="Star rating"
                value={profile.starRating}
                options={[1, 2, 3, 4, 5].map((value) => ({
                  value: String(value),
                  label: `${value} stars`,
                }))}
                onChange={(event) =>
                  setProfile((current) => ({
                    ...current,
                    starRating: event.target.value,
                  }))
                }
              />
              <Input
                label="Address"
                required
                maxLength={300}
                value={profile.address}
                onChange={(event) =>
                  setProfile((current) => ({
                    ...current,
                    address: event.target.value,
                  }))
                }
              />
              <div>
                <Input
                  label="City"
                  required
                  value={cityName}
                  autoComplete="off"
                  hint="Select a seeded city; its country is derived by the server."
                  onChange={(event) => {
                    setCityName(event.target.value);
                    setCitySearch(event.target.value);
                    setProfile((current) => ({ ...current, city: "" }));
                  }}
                />
                {searchingCities && (
                  <p role="status" className="mt-2 text-xs text-text-muted">
                    Finding cities…
                  </p>
                )}
                {citySearch && (
                  <div className="mt-2 max-h-44 overflow-y-auto rounded-lg border border-border bg-surface">
                    {cities.length
                      ? cities.map((city) => (
                          <button
                            key={city.id}
                            type="button"
                            className="block w-full px-3 py-2 text-left text-sm text-text hover:bg-primary-soft"
                            onClick={() => {
                              setCityName(`${city.name}, ${city.countryCode}`);
                              setCitySearch("");
                              setProfile((current) => ({
                                ...current,
                                city: city.id,
                              }));
                            }}
                          >
                            {city.name}, {city.countryCode}
                          </button>
                        ))
                      : !searchingCities && (
                          <p className="p-3 text-xs text-text-muted">
                            No cities found. Try another name.
                          </p>
                        )}
                  </div>
                )}
              </div>
            </div>
            <Textarea
              label="Description"
              maxLength={5000}
              rows={4}
              value={profile.description}
              onChange={(event) =>
                setProfile((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
            />
            <Input
              label="Amenities"
              value={profile.amenities}
              onChange={(event) =>
                setProfile((current) => ({
                  ...current,
                  amenities: event.target.value,
                }))
              }
              hint="Comma separated, up to 50 amenities."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Contact email"
                type="email"
                maxLength={255}
                value={profile.contactEmail}
                onChange={(event) =>
                  setProfile((current) => ({
                    ...current,
                    contactEmail: event.target.value,
                  }))
                }
                hint="Leave blank to preserve an existing email."
              />
              <Input
                label="Contact phone"
                maxLength={30}
                value={profile.contactPhone}
                onChange={(event) =>
                  setProfile((current) => ({
                    ...current,
                    contactPhone: event.target.value,
                  }))
                }
              />
              <Input
                label="Latitude"
                type="number"
                step="any"
                min={-90}
                max={90}
                value={profile.latitude}
                onChange={(event) =>
                  setProfile((current) => ({
                    ...current,
                    latitude: event.target.value,
                  }))
                }
              />
              <Input
                label="Longitude"
                type="number"
                step="any"
                min={-180}
                max={180}
                value={profile.longitude}
                onChange={(event) =>
                  setProfile((current) => ({
                    ...current,
                    longitude: event.target.value,
                  }))
                }
              />
            </div>
            <p className="text-xs text-text-muted">
              Prices use {hotel.baseCurrency}. Blank coordinates preserve their
              existing values.
            </p>
            <Button
              type="submit"
              isLoading={busy === "profile"}
              disabled={Boolean(busy)}
            >
              Save hotel profile
            </Button>
          </fieldset>
        </form>
      </Card>
      <Card className="space-y-5">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-text">
            <ImagePlus className="h-5 w-5 text-primary" /> Hotel photos
          </h2>
          <p className="mt-2 text-sm text-text-muted">
            {hotel.images.length} of 5 photos · JPG or PNG · 5 MB maximum per
            image
          </p>
        </div>
        {!hotel.images.length && (
          <EmptyState
            title="Give guests a first look"
            description="Upload photos of your hotel, rooms, or shared spaces."
          />
        )}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {hotel.images.map((photo, index) => {
            const src = resolveAssetUrl(photo.url);
            return (
              <div
                key={photo.filename}
                className="overflow-hidden rounded-xl border border-border"
              >
                <div className="relative flex h-44 items-center justify-center bg-surface-muted text-primary">
                  {src ? (
                    <Image
                      src={src}
                      alt={`Hotel photo ${index + 1}`}
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="object-cover"
                    />
                  ) : (
                    <Building2
                      className="h-10 w-10 opacity-40"
                      aria-label={`Hotel photo ${index + 1} unavailable`}
                    />
                  )}
                </div>
                <div className="flex items-center justify-between p-3">
                  <span className="text-xs text-text-muted">
                    Photo {index + 1}
                  </span>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={Boolean(busy)}
                    onClick={() => setRemoveImage(photo)}
                    aria-label={`Remove photo ${index + 1}`}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
        <form onSubmit={upload}>
          <fieldset
            disabled={!ready}
            className="min-w-0 w-full flex flex-wrap items-end gap-4"
          >
            <div className="min-w-0 flex-1">
              <Input
                ref={fileInput}
                label="Choose hotel photos"
                type="file"
                accept="image/jpeg,image/png"
                multiple
                disabled={Boolean(busy) || hotel.images.length >= 5}
                onChange={(event) => {
                  const chosen = Array.from(event.target.files ?? []);
                  setFiles(chosen);
                  setError(
                    chosen.length
                      ? validateHotelImages(chosen, hotel.images.length)
                      : null,
                  );
                }}
                hint="The server also verifies the actual file content."
              />
            </div>
            <Button
              type="submit"
              disabled={
                Boolean(busy) || !files.length || hotel.images.length >= 5
              }
              isLoading={busy === "images"}
            >
              Upload photos
            </Button>
          </fieldset>
        </form>
      </Card>
      <Card>
        <h2 className="text-xl font-bold text-text">Guest policies</h2>
        <p className="mb-5 mt-2 text-sm text-text-muted">
          Changes apply to future bookings. Existing reservations keep their
          captured policies.
        </p>
        <form onSubmit={savePolicies}>
          <fieldset disabled={!ready} className="min-w-0 w-full space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Check-in time"
                type="time"
                required
                value={policies.checkInTime}
                onChange={(event) =>
                  setPolicies((current) => ({
                    ...current,
                    checkInTime: event.target.value,
                  }))
                }
              />
              <Input
                label="Check-out time"
                type="time"
                required
                value={policies.checkOutTime}
                onChange={(event) =>
                  setPolicies((current) => ({
                    ...current,
                    checkOutTime: event.target.value,
                  }))
                }
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ["allowCancellation", "Allow cancellations"],
                  ["childrenAllowed", "Children allowed"],
                  ["petsAllowed", "Pets allowed"],
                  ["smokingAllowed", "Smoking allowed"],
                ] as const
              ).map(([field, label]) => (
                <label
                  key={field}
                  className="flex items-center gap-3 rounded-lg border border-border p-3 text-sm text-text"
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-primary"
                    checked={policies[field]}
                    onChange={(event) =>
                      setPolicies((current) => ({
                        ...current,
                        [field]: event.target.checked,
                      }))
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
            <fieldset className="space-y-3 rounded-xl border border-border p-4">
              <legend className="px-2 text-sm font-semibold text-text">
                Cancellation refund tiers
              </legend>
              <p className="text-xs leading-5 text-text-muted">
                The highest threshold at or below the whole days remaining
                before check-in applies. If none applies, the refund is 0%.
                Tiers are retained when cancellation is disabled.
              </p>
              {!tiers.length && (
                <p className="text-sm text-text-muted">
                  No refund tiers configured.
                </p>
              )}
              {tiers.map((tier, index) => (
                <div
                  key={tier.key}
                  className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"
                >
                  <Input
                    label={`Days before check-in · tier ${index + 1}`}
                    required
                    type="number"
                    min={0}
                    max={3650}
                    value={tier.days}
                    onChange={(event) =>
                      setTiers(
                        tiers.map((item) =>
                          item.key === tier.key
                            ? { ...item, days: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                  <Input
                    label={`Refund percentage · tier ${index + 1}`}
                    required
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={tier.refund}
                    onChange={(event) =>
                      setTiers(
                        tiers.map((item) =>
                          item.key === tier.key
                            ? { ...item, refund: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                  <Button
                    variant="ghost"
                    onClick={() =>
                      setTiers(tiers.filter((item) => item.key !== tier.key))
                    }
                    aria-label={`Remove tier ${index + 1}`}
                  >
                    Remove tier
                  </Button>
                </div>
              ))}
              <Button
                variant="outline"
                disabled={tiers.length >= 50}
                onClick={() =>
                  setTiers([
                    ...tiers,
                    { key: `new-${nextTier.current++}`, days: "", refund: "" },
                  ])
                }
              >
                Add refund tier
              </Button>
            </fieldset>
            <Textarea
              label="House rules and terms"
              rows={4}
              maxLength={5000}
              value={policies.termsText ?? ""}
              onChange={(event) =>
                setPolicies((current) => ({
                  ...current,
                  termsText: event.target.value,
                }))
              }
            />
            <Button
              type="submit"
              isLoading={busy === "policies"}
              disabled={Boolean(busy)}
            >
              Save hotel policies
            </Button>
          </fieldset>
        </form>
      </Card>
      <ConfirmDialog
        open={Boolean(removeImage)}
        onClose={() => {
          if (!busy) setRemoveImage(null);
        }}
        onConfirm={removePhoto}
        title="Remove this hotel photo?"
        description="This photo will be removed from the public hotel profile."
        confirmLabel="Remove photo"
        variant="danger"
        isLoading={busy === "images"}
      />
    </div>
  );
}
