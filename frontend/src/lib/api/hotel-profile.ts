import { apiFetch } from "@/lib/api/client";

export interface ProfileImage {
  _id?: string;
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt?: string;
}
export interface ProfilePolicies {
  checkInTime: string;
  checkOutTime: string;
  allowCancellation: boolean;
  cancellationTiers: { daysBeforeCheckIn: number; refundPercentage: number }[];
  childrenAllowed: boolean;
  petsAllowed: boolean;
  smokingAllowed: boolean;
  termsText?: string;
  freeCancellationDaysBeforeCheckIn?: number;
  cancellationFeePercentage?: number;
  noShowFeePercentage?: number;
}
export interface ManagedHotelProfile {
  _id: string;
  name: string;
  address: string;
  description?: string;
  city: string;
  cityName?: string;
  countryCode?: string;
  starRating: number;
  amenities: string[];
  images: ProfileImage[];
  baseCurrency: string;
  latitude?: number;
  longitude?: number;
  contactEmail?: string;
  contactPhone?: string;
  policies: ProfilePolicies;
}
export interface HotelProfileFields {
  name: string;
  address: string;
  description: string;
  city: string;
  starRating: number;
  amenities: string[];
  latitude?: number;
  longitude?: number;
  contactEmail?: string;
  contactPhone?: string;
}
export function validateHotelImages(
  files: File[],
  currentCount: number,
): string | null {
  if (!files.length) return "Choose at least one JPG or PNG image.";
  if (files.length + currentCount > 5)
    return "A hotel can have at most 5 images. Remove an existing photo first.";
  if (files.some((file) => !["image/jpeg", "image/png"].includes(file.type)))
    return "Only JPG and PNG images are allowed.";
  if (files.some((file) => file.size < 1 || file.size > 5 * 1024 * 1024))
    return "Each image must be nonempty and at most 5 MB.";
  return null;
}
export const hotelProfileApi = {
  update: (id: string, body: HotelProfileFields | { images: ProfileImage[] }) =>
    apiFetch<ManagedHotelProfile>(`/hotels/${id}`, { method: "PATCH", body }),
  upload: (id: string, files: File[]) => {
    const body = new FormData();
    files.forEach((file) => body.append("images", file));
    return apiFetch<ManagedHotelProfile>(`/hotels/${id}/images`, {
      method: "POST",
      body,
    });
  },
  policies: (id: string, body: ProfilePolicies) =>
    apiFetch<ManagedHotelProfile>(`/hotels/${id}/policies`, {
      method: "PUT",
      body,
    }),
};
