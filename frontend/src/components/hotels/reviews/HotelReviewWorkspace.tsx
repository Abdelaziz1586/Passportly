"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { MessageSquare, Star } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { ReportContentSlot } from "@/components/slots/ReportContentSlot";
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Input,
  PageLoading,
  Pagination,
  Select,
  Textarea,
  useToast,
} from "@/components/ui";
import { getErrorMessage } from "@/lib/api/client";
import {
  hotelReviewEditorApi as api,
  type BookingReviewContext,
  type EditorReview,
  type EditorReviewPage,
} from "@/lib/api/hotel-review-editor";
import { ReportTargetType, Role } from "@/types/enums";

export function HotelReviewWorkspace({
  hotelId,
  bookingId,
}: {
  hotelId: string;
  bookingId: string;
}) {
  const { user, isLoading: sessionLoading } = useAuth();
  const { toast } = useToast();
  const [context, setContext] = useState<BookingReviewContext | null>(null);
  const [reviews, setReviews] = useState<EditorReviewPage | null>(null);
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [rating, setRating] = useState("5");
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<EditorReview | null>(null);
  const [replyId, setReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const traveler = user?.role === Role.REGISTERED_USER;
  const canReply =
    user?.role === Role.ADMIN ||
    (user?.role === Role.HOTEL_MODERATOR &&
      user.assignedProviderType === "hotel" &&
      user.assignedProviderId?.toLowerCase() === hotelId);
  const validBooking = /^[a-f\d]{24}$/i.test(bookingId);
  useEffect(() => {
    if (!user || (!traveler && !canReply)) return;
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setListError(null);
    void api
      .list(hotelId, page, controller.signal)
      .then((list) => {
        if (!active) return;
        setReviews(list);
      })
      .catch((err: unknown) => {
        if (active) {
          setReviews(null);
          setListError(getErrorMessage(err, "Unable to load reviews."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [user, traveler, canReply, hotelId, page, refresh]);
  useEffect(() => {
    setContext(null);
    if (!traveler) return;
    setError(
      !bookingId || validBooking
        ? null
        : "The booking link is invalid. Open a reservation from My hotel bookings.",
    );
    if (!validBooking) return;
    const controller = new AbortController();
    let active = true;
    void api
      .context(bookingId, controller.signal)
      .then((own) => {
        if (!active) return;
        if (own.hotelId.toLowerCase() !== hotelId)
          setError(
            "This booking belongs to another hotel. Open its review link from your booking details.",
          );
        else {
          setContext(own);
          setRating(String(own.review?.rating ?? 5));
          setTitle(own.review?.title ?? "");
          setComment(own.review?.comment ?? "");
        }
      })
      .catch((err: unknown) => {
        if (active)
          setError(getErrorMessage(err, "Unable to load your booking review."));
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [user, traveler, validBooking, bookingId, hotelId, refresh]);
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!context || busy) return;
    if (
      !["1", "2", "3", "4", "5"].includes(rating) ||
      title.trim().length > 150 ||
      comment.trim().length > 1000
    ) {
      setError(
        "Use a rating from 1 to 5, a title up to 150 characters, and a comment up to 1000 characters.",
      );
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const fields = {
        rating: Number(rating),
        title: title.trim(),
        comment: comment.trim(),
      };
      if (context.review) await api.update(context.review._id, fields);
      else await api.create(bookingId, fields);
      toast({
        title: context.review ? "Review updated" : "Review submitted",
        variant: "success",
      });
      setRefresh((value) => value + 1);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to save your review."));
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!deleting || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.remove(deleting._id);
      setDeleting(null);
      toast({ title: "Review deleted", variant: "success" });
      setRefresh((value) => value + 1);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to delete this review."));
    } finally {
      setBusy(false);
    }
  }
  async function reply(event: FormEvent) {
    event.preventDefault();
    if (!replyId || busy || !canReply) return;
    if (!replyText.trim() || replyText.trim().length > 1000) {
      setError("Enter a hotel reply between 1 and 1000 characters.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.reply(replyId, replyText.trim());
      setReplyId(null);
      setReplyText("");
      toast({ title: "Hotel response saved", variant: "success" });
      setRefresh((value) => value + 1);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to save the hotel response."));
    } finally {
      setBusy(false);
    }
  }
  if (sessionLoading) return <PageLoading message="Checking your session…" />;
  if (!user) {
    const path = `/hotels/${hotelId}/review${bookingId ? `?bookingId=${encodeURIComponent(bookingId)}` : ""}`;
    return (
      <EmptyState
        title="Sign in to manage reviews"
        description="Your completed-stay booking link will be preserved."
        action={
          <Link
            className="font-semibold text-primary hover:underline"
            href={`/login?redirect=${encodeURIComponent(path)}`}
          >
            Sign in
          </Link>
        }
      />
    );
  }
  if (!traveler && !canReply)
    return (
      <Alert variant="danger" title="Access restricted">
        Only travelers or the moderator assigned to this hotel can manage these
        reviews.
      </Alert>
    );
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href={`/hotels/${hotelId}`}
        className="text-sm font-medium text-primary hover:underline"
      >
        ← Hotel details
      </Link>
      <header>
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary">
          <MessageSquare className="h-4 w-4" /> Guest experiences
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-text">
          {traveler ? "Your stay, in your words." : "Respond to your guests."}
        </h1>
        <p className="mt-3 text-sm text-text-muted">
          {traveler
            ? "One review per completed stay. Your rating helps fellow travelers find their next stay."
            : "A thoughtful response is visible alongside the guest review."}
        </p>
      </header>
      <ErrorBanner
        message={error}
        onRetry={() => setRefresh((value) => value + 1)}
      />
      {loading && (
        <p role="status" className="text-sm text-primary">
          Refreshing reviews…
        </p>
      )}
      {traveler && !bookingId && (
        <EmptyState
          title="Choose a completed booking"
          description="Open the review action on a reservation to create or manage its review."
          action={
            <Link
              href="/bookings/hotels"
              className="font-semibold text-primary hover:underline"
            >
              My hotel bookings
            </Link>
          }
        />
      )}
      {traveler && context && (
        <Card>
          {!context.eligible && !context.review ? (
            <Alert variant="info" title="Your stay is not eligible yet">
              Reviews open after the UTC check-out date of a confirmed or
              completed stay. Current booking status: {context.bookingStatus}.
            </Alert>
          ) : (
            <form onSubmit={save} className="space-y-4">
              <h2 className="text-xl font-bold text-text">
                {context.review ? "Edit your review" : "Write a review"}
              </h2>
              <p className="text-xs text-text-muted">
                Booking ending{" "}
                {new Date(context.checkOutDate).toLocaleDateString("en", {
                  timeZone: "UTC",
                })}
              </p>
              {context.review?.isHidden && (
                <Alert variant="warning">
                  This review is hidden by moderation. Editing it does not make
                  it public.
                </Alert>
              )}
              <Select
                label="Your rating"
                required
                value={rating}
                options={[5, 4, 3, 2, 1].map((value) => ({
                  value: String(value),
                  label: `${value} / 5`,
                }))}
                onChange={(event) => setRating(event.target.value)}
              />
              <Input
                label="Review title"
                maxLength={150}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
              <Textarea
                label="Your experience"
                maxLength={1000}
                rows={5}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                hint={`${comment.length}/1000 characters`}
              />
              <div className="flex flex-wrap gap-3">
                <Button type="submit" isLoading={busy} disabled={loading}>
                  {context.review ? "Save review" : "Submit review"}
                </Button>
                {context.review && (
                  <Button
                    variant="danger"
                    onClick={() => setDeleting(context.review)}
                    disabled={busy || loading}
                  >
                    Delete my review
                  </Button>
                )}
              </div>
            </form>
          )}
        </Card>
      )}
      <section className="space-y-4" aria-labelledby="visible-reviews">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="visible-reviews" className="text-xl font-bold text-text">
            Guest reviews
          </h2>
          {reviews && (
            <Badge variant="primary">
              <Star className="mr-1 h-3 w-3" />
              {reviews.reviewCount ? reviews.averageRating.toFixed(1) : "—"} / 5
              · {reviews.reviewCount} reviews
            </Badge>
          )}
        </div>
        <ErrorBanner
          message={listError}
          onRetry={() => setRefresh((value) => value + 1)}
        />
        {reviews && !reviews.data.length && (
          <EmptyState
            title="No visible reviews on this page"
            description="Completed stays can share their experience here."
          />
        )}
        {reviews?.data.map((review) => (
          <Card key={review._id} className="space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-semibold text-text">
                  {review.authorName || "Guest"}
                </h3>
                {review.createdAt && (
                  <p className="mt-1 text-xs text-text-muted">
                    {new Date(review.createdAt).toLocaleDateString("en", {
                      timeZone: "UTC",
                    })}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="accent">{review.rating} / 5</Badge>
                {review._id !== context?.review?._id && (
                  <ReportContentSlot
                    targetType={ReportTargetType.REVIEW}
                    targetId={review._id}
                    label="Report"
                    targetTitle={review.title || "Hotel review"}
                  />
                )}
              </div>
            </div>
            {review.title && (
              <p className="font-medium text-text">{review.title}</p>
            )}
            {review.comment && (
              <p className="whitespace-pre-line text-sm text-text-muted">
                {review.comment}
              </p>
            )}
            {review.moderatorReply && (
              <blockquote className="rounded-lg border-l-2 border-primary bg-primary-soft p-4 text-sm text-text">
                <strong className="text-xs text-primary">Hotel response</strong>
                <p className="mt-2 whitespace-pre-line">
                  {review.moderatorReply.replyText}
                </p>
              </blockquote>
            )}
            {canReply && (
              <div className="border-t border-border pt-3">
                {replyId === review._id ? (
                  <form onSubmit={reply} className="space-y-3">
                    <Textarea
                      label="Hotel response"
                      required
                      maxLength={1000}
                      rows={4}
                      value={replyText}
                      onChange={(event) => setReplyText(event.target.value)}
                      hint={`${replyText.length}/1000 characters`}
                    />
                    <div className="flex gap-3">
                      <Button type="submit" isLoading={busy}>
                        Save response
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => setReplyId(null)}
                        disabled={busy}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <Button
                    variant="outline"
                    disabled={busy || loading}
                    onClick={() => {
                      setReplyId(review._id);
                      setReplyText(review.moderatorReply?.replyText ?? "");
                    }}
                  >
                    {review.moderatorReply
                      ? "Edit hotel response"
                      : "Reply to review"}
                  </Button>
                )}
              </div>
            )}
            {user.role === Role.ADMIN && (
              <Button
                size="sm"
                variant="danger"
                onClick={() => setDeleting(review)}
                disabled={busy || loading}
              >
                Delete review
              </Button>
            )}
          </Card>
        ))}
        {reviews && (
          <Pagination
            page={reviews.page}
            totalPages={reviews.totalPages}
            total={reviews.total}
            onPageChange={setPage}
          />
        )}
      </section>
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => {
          if (!busy) setDeleting(null);
        }}
        onConfirm={remove}
        title="Delete this review?"
        description="The review and its hotel response will be removed. The hotel's rating will be recalculated."
        confirmLabel="Delete review"
        variant="danger"
        isLoading={busy}
      />
    </div>
  );
}
