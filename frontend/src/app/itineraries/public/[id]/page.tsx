import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { FavouriteButton } from "@/components/favourites/FavouriteButton";
import { ReportContentSlot } from "@/components/slots/ReportContentSlot";
import { Card, Badge, EmptyState } from "@/components/ui";
import { CloneItineraryButton } from "@/components/itineraries/public/CloneItineraryButton";
import { serverApiFetch } from "@/lib/api/server";
import { ApiError, resolveAssetUrl } from "@/lib/api/client";
import { authorName, type PublicItinerary } from "@/lib/api/itineraries";
import { FavouriteTargetType, ReportTargetType } from "@/types/enums";

export const revalidate = 60;
export const dynamicParams = true;
// Render public IDs on first visit, then regenerate the page on the ISR interval.
export function generateStaticParams(): { id: string }[] {
  return [];
}
const getPlan = cache(async (id: string) => {
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  try {
    return await serverApiFetch<PublicItinerary>(`/itineraries/public/${id}`, {
      revalidate: 60,
      withAuthCookies: false,
    });
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    throw error;
  }
});
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const plan = await getPlan((await params).id);
  return {
    title: `${plan.title} | Public itinerary`,
    description:
      plan.description ||
      `${plan.days.length}-day travel itinerary by ${authorName(plan)}.`,
    alternates: { canonical: `/itineraries/public/${plan._id}` },
    openGraph: {
      title: plan.title,
      description: plan.description || "Discover a community travel plan.",
    },
  };
}
export default async function PublicItineraryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const plan = await getPlan((await params).id);
  return (
    <section className="mx-auto max-w-4xl space-y-8 px-4 py-10">
      <Link href="/itineraries/explore" className="text-primary underline">
        ← Explore plans
      </Link>
      <header className="space-y-3">
        <Badge variant="info">
          {plan.days.length} days · {plan.displayCurrency}
        </Badge>
        <h1 className="text-4xl font-bold text-text">{plan.title}</h1>
        <p className="text-text-muted">{plan.description}</p>
        <p className="text-sm text-text-subtle">
          Shared by {authorName(plan)} · Starts {plan.startDate.slice(0, 10)}
        </p>
        {plan.clonedFromItinerary && (
          <p className="text-sm text-text-muted">
            Adapted from{" "}
            <Link
              href={`/itineraries/public/${plan.clonedFromItinerary}`}
              className="text-primary underline"
            >
              another traveler’s original plan
            </Link>
            {plan.clonedFromUser
              ? " (original creator credited on the source plan)."
              : "."}
          </p>
        )}
      </header>
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <CloneItineraryButton id={plan._id} />
          <FavouriteButton
            targetType={FavouriteTargetType.ITINERARY}
            targetId={plan._id}
            label="Save Itinerary"
          />
        </div>
        <ReportContentSlot
          targetType={ReportTargetType.ITINERARY}
          targetId={plan._id}
          label="Report itinerary"
          targetTitle={plan.title}
        />
      </Card>
      {!plan.days.length && (
        <EmptyState
          title="The adventure is still taking shape"
          description="The author has not added any days yet."
        />
      )}
      {plan.days.map((day) => (
        <Card key={day._id} className="space-y-4">
          <div>
            <p className="text-sm font-semibold text-primary">
              Day {day.dayNumber} · {day.date.slice(0, 10)}
            </p>
            <h2 className="text-xl font-semibold text-text">
              {day.title || day.cityName || "A day to explore"}
            </h2>
            <p className="text-sm text-text-muted">{day.cityName}</p>
            <p className="mt-2 whitespace-pre-wrap text-text-muted">
              {day.notes}
            </p>
          </div>
          {!day.activities?.length && (
            <p className="text-sm text-text-subtle">No activities planned.</p>
          )}
          {day.activities?.map((activity) => (
            <article
              key={activity._id}
              className="space-y-2 border-t border-border pt-4"
            >
              <h3 className="font-semibold text-text">
                {activity.startTime &&
                  `${activity.startTime}${activity.endTime ? `–${activity.endTime}` : ""} · `}
                {activity.title}
              </h3>
              <p className="text-sm text-text-muted">{activity.locationName}</p>
              <p className="whitespace-pre-wrap text-sm text-text-muted">
                {activity.description}
              </p>
              <div className="flex flex-wrap gap-3">
                {activity.images?.map((image) => (
                  <Image
                    key={image._id}
                    src={resolveAssetUrl(image.url) || image.url}
                    alt={image.caption || activity.title}
                    width={240}
                    height={160}
                    unoptimized
                    className="rounded-lg object-cover"
                  />
                ))}
              </div>
            </article>
          ))}
        </Card>
      ))}
    </section>
  );
}
