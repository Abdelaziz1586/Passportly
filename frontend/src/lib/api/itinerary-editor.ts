import { apiFetch } from "@/lib/api/client";

export interface EditorImage {
  _id: string;
  url: string;
  filename: string;
}
export interface EditorActivity {
  _id: string;
  title: string;
  description?: string;
  category?: string;
  locationName?: string;
  startTime?: string;
  endTime?: string;
  attraction?: string | null;
  orderIndex: number;
  images: EditorImage[];
}
export interface EditorDay {
  _id: string;
  dayNumber: number;
  date: string;
  city?: string | null;
  cityName?: string;
  title?: string;
  notes?: string;
  activities: EditorActivity[];
}
export interface EditorItinerary {
  _id: string;
  title: string;
  description?: string;
  displayCurrency: string;
  visibility: string;
  days: EditorDay[];
  clonedFromItinerary?: string | null;
}
export interface DayInput {
  title: string;
  notes: string;
  cityId?: string;
  cityName?: string;
}
export interface ActivityInput {
  title: string;
  description: string;
  category: string;
  locationName: string;
  startTime?: string;
  endTime?: string;
  attractionId?: string;
  orderIndex: number;
}
const path = (id: string) => `/itineraries/${encodeURIComponent(id)}`;
export const itineraryEditorApi = {
  get: (id: string) => apiFetch<EditorItinerary>(path(id)),
  addDay: (id: string, body: DayInput) =>
    apiFetch(`${path(id)}/days`, { method: "POST", body }),
  updateDay: (id: string, dayId: string, body: DayInput) =>
    apiFetch(`${path(id)}/days/${encodeURIComponent(dayId)}`, {
      method: "PATCH",
      body,
    }),
  deleteDay: (id: string, dayId: string) =>
    apiFetch(`${path(id)}/days/${encodeURIComponent(dayId)}`, {
      method: "DELETE",
    }),
  reorder: (id: string, dayIds: string[]) =>
    apiFetch(`${path(id)}/days/reorder`, { method: "PATCH", body: { dayIds } }),
  addActivity: (id: string, dayId: string, body: ActivityInput) =>
    apiFetch(`${path(id)}/days/${encodeURIComponent(dayId)}/activities`, {
      method: "POST",
      body,
    }),
  updateActivity: (id: string, body: ActivityInput) =>
    apiFetch(`/activities/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body,
    }),
  deleteActivity: (id: string) =>
    apiFetch(`/activities/${encodeURIComponent(id)}`, { method: "DELETE" }),
  uploadImage: (id: string, file: File) => {
    const body = new FormData();
    body.set("file", file);
    return apiFetch(`/activities/${encodeURIComponent(id)}/images`, {
      method: "POST",
      body,
    });
  },
  deleteImage: (id: string, imageId: string) =>
    apiFetch(
      `/activities/${encodeURIComponent(id)}/images/${encodeURIComponent(imageId)}`,
      { method: "DELETE" },
    ),
};
