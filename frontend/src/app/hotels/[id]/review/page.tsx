import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HotelReviewWorkspace } from "@/components/hotels/reviews/HotelReviewWorkspace";
export const metadata: Metadata = {
  title: "Manage hotel reviews | Passportly",
};
export default async function ReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ bookingId?: string | string[] }>;
}) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  const query = await searchParams;
  const bookingId = Array.isArray(query.bookingId)
    ? (query.bookingId[0] ?? "")
    : (query.bookingId ?? "");
  return (
    <HotelReviewWorkspace
      hotelId={id.toLowerCase()}
      bookingId={bookingId.toLowerCase()}
    />
  );
}
