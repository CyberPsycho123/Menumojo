"use client";

import { useEffect, useMemo, useState, type JSX } from "react";
import DashboardShell from "../components/DashboardShell";
import { useRestaurant } from "../components/RestaurantProvider";
import { backendConfig } from "../config/connection";
import type { RestaurantRecord } from "../data/dashboard";

type GuestReview = {
  id: string;
  username: string;
  rating: number;
  comment: string;
  createdAt?: string;
};

type ReviewsResponse = {
  success?: boolean;
  message?: string;
  reviews?: GuestReview[];
};

function formatReviewDate(value?: string): string {
  if (!value) return "Recent review";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recent review";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export default function ReviewsPage(): JSX.Element {
  const { restaurant, menuItems, isLoading } = useRestaurant();
  const foods = useMemo(
    () => [...(restaurant ? [restaurant] : []), ...menuItems],
    [restaurant, menuItems],
  );
  const [reviewsByFood, setReviewsByFood] = useState<Record<string, GuestReview[]>>({});
  const [isLoadingReviews, setIsLoadingReviews] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!backendConfig.server || foods.length === 0) {
      setReviewsByFood({});
      setIsLoadingReviews(false);
      return;
    }

    const controller = new AbortController();
    setIsLoadingReviews(true);
    setError("");

    void Promise.all(foods.map(async (food) => {
      const response = await fetch(
        `${backendConfig.server}/review/${encodeURIComponent(food._id)}`,
        { signal: controller.signal },
      );
      const data: ReviewsResponse = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? `Unable to load reviews for ${food.food.name}.`);
      }
      return [food._id, data.reviews ?? []] as const;
    }))
      .then((entries) => {
        setReviewsByFood(Object.fromEntries(entries));
      })
      .catch((loadError: unknown) => {
        if (!(loadError instanceof DOMException && loadError.name === "AbortError")) {
          setError(loadError instanceof Error ? loadError.message : "Unable to load reviews.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingReviews(false);
      });

    return () => controller.abort();
  }, [foods]);

  const allReviews = foods.flatMap((food) => reviewsByFood[food._id] ?? []);
  const averageRating = allReviews.length
    ? allReviews.reduce((total, review) => total + review.rating, 0) / allReviews.length
    : 0;
  const ratingCounts = [5, 4, 3, 2, 1].map((rating) => ({
    rating,
    count: allReviews.filter((review) => review.rating === rating).length,
  }));

  return (
    <DashboardShell active="Reviews">
      <main className="mx-auto max-w-[1500px] px-4 pb-24 pt-7 sm:px-7 sm:pt-9 lg:px-10 lg:pb-14">
        <header className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#78927b]">
              {restaurant?.name ?? "Your restaurant"} <span className="px-1 text-[#c1c9c0]">/</span> Guest feedback
            </p>
            <h1 className="mt-2 text-[clamp(1.8rem,4vw,2.7rem)] font-semibold tracking-[-.06em] text-[#293a2f]">
              Reviews &amp; ratings
            </h1>
            <p className="mt-1.5 max-w-xl text-xs leading-5 text-[#89958b]">
              See how guests feel about every dish on your menu and what keeps them coming back.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-[#e5ebe3] bg-white px-3.5 py-2 text-[10px] font-semibold text-[#627568]">
            <span className="size-2 rounded-full bg-[#75a47a]" />
            {foods.length} {foods.length === 1 ? "dish" : "dishes"} on your menu
          </div>
        </header>

        {error ? (
          <p role="alert" className="mb-5 rounded-2xl border border-[#f0d7d1] bg-[#fff7f4] px-4 py-3 text-xs text-[#a44c3f]">
            {error}
          </p>
        ) : null}

        <section className="mb-7 grid gap-4 lg:grid-cols-[minmax(260px,.85fr)_minmax(0,1.4fr)]">
          <article className="relative overflow-hidden rounded-[24px] bg-[#314d39] p-6 text-white sm:p-7">
            <div aria-hidden="true" className="absolute -right-10 -top-16 size-48 rounded-full border border-white/10" />
            <div aria-hidden="true" className="absolute -right-1 -top-7 size-32 rounded-full border border-white/10" />
            <p className="relative text-[10px] font-semibold uppercase tracking-[.16em] text-[#c3d2c1]">Guest rating</p>
            <div className="relative mt-4 flex items-end gap-2">
              <span className="text-6xl font-semibold leading-none tracking-[-.07em]">{averageRating.toFixed(1)}</span>
              <span className="mb-1 text-2xl text-[#e6bd68]">★</span>
              <span className="mb-1.5 text-[10px] text-[#c3d2c1]">/ 5</span>
            </div>
            <p className="relative mt-3 text-[11px] text-[#d4dfd1]">
              {allReviews.length} {allReviews.length === 1 ? "guest review" : "guest reviews"} across your menu
            </p>
            <div className="relative mt-6 flex flex-wrap gap-2">
              <span className="rounded-full bg-white/10 px-3 py-1.5 text-[9px] font-medium text-[#edf3eb]">
                {foods.filter((food) => (reviewsByFood[food._id]?.length ?? 0) > 0).length} dishes reviewed
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1.5 text-[9px] font-medium text-[#edf3eb]">
                {ratingCounts[0]?.count ?? 0} five-star reviews
              </span>
            </div>
          </article>

          <article className="rounded-[24px] border border-[#e7ece5] bg-white p-5 sm:p-7">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-[#35453a]">Rating breakdown</h2>
                <p className="mt-1 text-[10px] text-[#9aa49b]">A quick look at all guest scores</p>
              </div>
              <span className="rounded-full bg-[#f2f6f0] px-3 py-1.5 text-[9px] font-semibold text-[#64806a]">All dishes</span>
            </div>
            <div className="mt-5 space-y-3">
              {ratingCounts.map(({ rating, count }) => {
                const percent = allReviews.length ? (count / allReviews.length) * 100 : 0;
                return (
                  <div key={rating} className="grid grid-cols-[38px_1fr_32px] items-center gap-3 text-[10px] text-[#718075]">
                    <span>{rating} <span className="text-[#c9a459]">★</span></span>
                    <div className="h-2 overflow-hidden rounded-full bg-[#eff2ed]">
                      <div className="h-full rounded-full bg-[#c9a459] transition-[width]" style={{ width: `${percent}%` }} />
                    </div>
                    <span className="text-right tabular-nums">{count}</span>
                  </div>
                );
              })}
            </div>
          </article>
        </section>

        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-[-.04em] text-[#293a2f]">Your food, guest by guest</h2>
            <p className="mt-1 text-[10px] text-[#89958b]">Ratings are calculated separately for each dish.</p>
          </div>
          <span className="text-[10px] font-medium text-[#8a968c]">{allReviews.length} total</span>
        </div>

        {isLoading || isLoadingReviews ? (
          <div className="grid gap-4 xl:grid-cols-2" aria-label="Loading food reviews">
            {Array.from({ length: 2 }, (_, index) => (
              <div key={index} className="h-64 animate-pulse rounded-[22px] border border-[#e7ece5] bg-white" />
            ))}
          </div>
        ) : foods.length === 0 ? (
          <div className="rounded-[22px] border border-dashed border-[#dce5da] bg-white px-6 py-14 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#edf3ec] text-2xl text-[#54745b]">☆</span>
            <h3 className="mt-4 text-sm font-semibold text-[#35453a]">Add a dish to start collecting reviews</h3>
            <p className="mt-1.5 text-xs text-[#89958b]">Your food ratings and guest comments will show up here.</p>
          </div>
        ) : (
          <section aria-label="Ratings by food" className="grid items-start gap-4 xl:grid-cols-2">
            {foods.map((food: RestaurantRecord) => {
              const foodReviews = reviewsByFood[food._id] ?? [];
              const score = food.food.rating ?? 0;
              return (
                <article key={food._id} className="overflow-hidden rounded-[22px] border border-[#e7ece5] bg-white shadow-[0_10px_30px_-26px_rgba(37,55,40,.3)]">
                  <div className="flex items-start justify-between gap-4 border-b border-[#edf1eb] p-5 sm:p-6">
                    <div className="min-w-0">
                      <p className="text-[9px] font-bold uppercase tracking-[.16em] text-[#8b988d]">{food.isMenuItem ? "Menu item" : "Featured dish"}</p>
                      <h3 className="mt-1.5 truncate text-base font-semibold tracking-[-.03em] text-[#35453a]">{food.food.name}</h3>
                      <p className="mt-1 text-[10px] text-[#9aa49b]">{food.food.isVegetarian ? "Vegetarian" : "Non-vegetarian"} <span className="px-1">·</span> ₹{food.food.price}</p>
                    </div>
                    <div className="shrink-0 rounded-2xl bg-[#f5f7f2] px-3.5 py-2.5 text-right">
                      <p className="text-2xl font-semibold leading-none tracking-[-.05em] text-[#35453a]">{score.toFixed(1)}</p>
                      <p className="mt-1 text-[9px] tracking-[.08em] text-[#c9a459]" aria-label={`${score} out of 5 stars`}>
                        {"★".repeat(Math.round(score))}{"☆".repeat(5 - Math.round(score))}
                      </p>
                    </div>
                  </div>
                  <div className="px-5 pb-5 sm:px-6 sm:pb-6">
                    <p className="mb-2 mt-4 text-[9px] font-bold uppercase tracking-[.14em] text-[#9aa49b]">
                      {foodReviews.length} {foodReviews.length === 1 ? "review" : "reviews"}
                    </p>
                    {foodReviews.length ? (
                      <ul className="divide-y divide-[#edf1eb]">
                        {foodReviews.map((review) => (
                          <li key={review.id} className="py-3 first:pt-2 last:pb-0">
                            <div className="flex items-center justify-between gap-3">
                              <p className="truncate text-[11px] font-semibold text-[#45564a]">{review.username}</p>
                              <span className="shrink-0 text-[10px] tracking-[.08em] text-[#c9a459]" aria-label={`${review.rating} out of 5 stars`}>
                                {"★".repeat(review.rating)}<span className="text-[#e4e8e1]">{"★".repeat(5 - review.rating)}</span>
                              </span>
                            </div>
                            <p className="mt-1.5 text-[11px] leading-5 text-[#68756b]">{review.comment}</p>
                            <p className="mt-1.5 text-[9px] text-[#a0aaa1]">{formatReviewDate(review.createdAt)}</p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="rounded-xl bg-[#f7f9f6] px-3.5 py-4 text-[10px] leading-5 text-[#8a968c]">
                        No reviews for this dish yet. Its rating will update as guests share feedback.
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </DashboardShell>
  );
}
