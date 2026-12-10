import { apiFetch } from "@/lib/api/client";
import type { PaginatedResponse } from "@/types/api";
import type { BookingStatus } from "@/types/enums";

export interface EditorReview {
  _id: string;
  rating: number;
  title?: string;
  comment?: string;
  isHidden?: boolean;
  authorName?: string;
  createdAt?: string;
  moderatorReply?: { replyText: string; repliedAt: string } | null;
}
export interface BookingReviewContext {
  bookingId: string;
  hotelId: string;
  bookingStatus: BookingStatus;
  checkOutDate: string;
  eligible: boolean;
  review: EditorReview | null;
}
export type EditorReviewPage = PaginatedResponse<EditorReview> & {
  averageRating: number;
  reviewCount: number;
};
export interface ReviewFields {
  rating: number;
  title: string;
  comment: string;
}
export const hotelReviewEditorApi = {
  context: (bookingId: string, signal?: AbortSignal) =>
    apiFetch<BookingReviewContext>(
      `/hotel-bookings/${encodeURIComponent(bookingId)}/review`,
      { signal },
    ),
  list: (hotelId: string, page: number, signal?: AbortSignal) =>
    apiFetch<EditorReviewPage>(
      `/hotels/${encodeURIComponent(hotelId)}/reviews`,
      { query: { page, limit: 5 }, signal },
    ),
  create: (bookingId: string, body: ReviewFields) =>
    apiFetch<EditorReview>(
      `/hotel-bookings/${encodeURIComponent(bookingId)}/review`,
      { method: "POST", body },
    ),
  update: (reviewId: string, body: ReviewFields) =>
    apiFetch<EditorReview>(`/reviews/${encodeURIComponent(reviewId)}`, {
      method: "PATCH",
      body,
    }),
  remove: (reviewId: string) =>
    apiFetch(`/reviews/${encodeURIComponent(reviewId)}`, { method: "DELETE" }),
  reply: (reviewId: string, replyText: string) =>
    apiFetch<EditorReview>(`/reviews/${encodeURIComponent(reviewId)}/reply`, {
      method: "POST",
      body: { replyText },
    }),
};
