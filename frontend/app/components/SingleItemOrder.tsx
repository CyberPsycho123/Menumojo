"use client";

import { useEffect, useState, type FormEvent, type JSX } from "react";
import { useRouter } from "next/navigation";
import { backendConfig } from "../config/connection";
import type {
  FeaturedFood,
  Restaurant,
} from "../data/restaurants";
import { formatCurrency, hasActiveOffer, resolveRestaurantImageUrl } from "../data/restaurants";

type SingleItemOrderProps = {
  item: FeaturedFood;
  restaurant: Restaurant;
};

// in future  add pay online  as "Cash on delivery"| "pay online"
// in future  add pay online  as ["Cash on delivery"| "pay online"] on line 498
type PaymentMethod = "Cash on delivery" ;

type Confirmation = {
  reference: string;
  quantity: number;
  total: number;
  paymentMethod: PaymentMethod;
};

type CreateOrderResponse = {
  success?: boolean;
  message?: string;
  order?: { _id: string; total: number };
};

type ItemReview = {
  id: string;
  username: string;
  rating: number;
  comment: string;
};

type ReviewsResponse = {
  success?: boolean;
  message?: string;
  foodRating?: number;
  reviews?: ItemReview[];
  review?: ItemReview;
};

const quantityLimit = 10;

function getDeliveryFee(offer?: string): number {
  return offer?.trim().toLocaleLowerCase() === "free delivery" ? 0 : 39;
}

export default function SingleItemOrder({
  item,
  restaurant,
}: SingleItemOrderProps): JSX.Element {
  const router = useRouter();
  const [quantity, setQuantity] = useState<number>(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number>(0);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("Cash on delivery");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState<boolean>(false);
  const [orderError, setOrderError] = useState<string>("");
  const [selectedRating, setSelectedRating] = useState<number>(0);
  const [reviewComment, setReviewComment] = useState<string>("");
  const [reviews, setReviews] = useState<ItemReview[]>([]);
  const [reviewError, setReviewError] = useState<string>("");
  const [reviewNotice, setReviewNotice] = useState<string>("");
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);
  const [foodRating, setFoodRating] = useState<number>(item.rating ?? 0);
  const subtotal = item.price * quantity;
  const deliveryFee = getDeliveryFee(restaurant.offer);
  const platformFee = 5;
  const total = subtotal + deliveryFee + platformFee;
  const isOutOfStock = restaurant.stocks <= 0;
  const selectedImage = item.images[selectedImageIndex];
  const formatPrice = (price: number): string =>
    formatCurrency(price);

  useEffect(() => {
    if (!backendConfig.server) return;
    let cancelled = false;

    void fetch(`${backendConfig.server}/review/${restaurant._id}`)
      .then(async (response) => {
        const result: ReviewsResponse = await response.json();
        if (!response.ok || !result.success) {
          throw new Error(result.message ?? "Unable to load reviews.");
        }
        if (!cancelled) setReviews(result.reviews ?? []);
      })
      .catch(() => {
        if (!cancelled) setReviewError("Reviews could not be loaded right now.");
      });

    return () => {
      cancelled = true;
    };
  }, [restaurant._id]);

  const changeQuantity = (amount: number): void => {
    setQuantity((currentQuantity) =>
      Math.min(quantityLimit, Math.max(1, currentQuantity + amount)),
    );
  };


  const startCheckout = (): void => {
    setIsCheckoutOpen(true);
    setConfirmation(null);
  };

  const placeOrder = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (isSubmittingOrder) return;
    if (!backendConfig.server) {
      setOrderError("The order service is not configured. Please try again later.");
      return;
    }

    setIsSubmittingOrder(true);
    setOrderError("");
    try {
      const response = await fetch(`${backendConfig.server}/order`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: restaurant._id,
          restaurant: restaurant.name,
          image: resolveRestaurantImageUrl(item.images[0]?.src ?? ""),
          items: [{ name: item.name, quantity, unitPrice: item.price }],
          deliveryFee,
          platformFee,
          paymentMethod,
        }),
      });
      const result: CreateOrderResponse = await response.json();
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok || !result.success || !result.order) {
        throw new Error(result.message ?? "Unable to place your order.");
      }

      setConfirmation({
        reference: result.order._id,
        quantity,
        total: result.order.total,
        paymentMethod,
      });
      setIsCheckoutOpen(false);
    } catch (error) {
      setOrderError(error instanceof Error ? error.message : "Unable to place your order.");
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  const submitReview = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const comment = reviewComment.trim();

    if (selectedRating === 0) {
      setReviewError("Choose a star rating before submitting your review.");
      setReviewNotice("");
      return;
    }

    if (comment.length < 8) {
      setReviewError("Please share at least 8 characters about this dish.");
      setReviewNotice("");
      return;
    }

    if (!backendConfig.server) {
      setReviewError("The review service is not configured. Please try again later.");
      return;
    }

    setIsSubmittingReview(true);
    setReviewError("");
    setReviewNotice("");
    try {
      const response = await fetch(`${backendConfig.server}/review/${restaurant._id}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: selectedRating, comment }),
      });
      const result: ReviewsResponse = await response.json();
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok || !result.success || !result.review) {
        throw new Error(result.message ?? "Unable to save your review.");
      }

      if (typeof result.foodRating === "number") {
        setFoodRating(result.foodRating);
      }
      setReviews((currentReviews) => [result.review!, ...currentReviews]);
      setSelectedRating(0);
      setReviewComment("");
      setReviewNotice("Thanks for sharing your review.");
    } catch (error) {
      setReviewError(error instanceof Error ? error.message : "Unable to save your review.");
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
      : null;

  return (
    <div className="space-y-8 lg:space-y-10">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
        <section aria-labelledby="item-details-heading">
          <div className="mb-5">
            <p className="text-[10px] font-bold tracking-[0.17em] text-[#df6044]">
              {restaurant.name.toUpperCase()} · FEATURED DISH
            </p>
            <h2
              id="item-details-heading"
              className="mt-2 text-2xl font-semibold tracking-[-0.05em] sm:text-[30px]"
            >
              Item details
            </h2>
          </div>

          <article className="overflow-hidden rounded-[24px] border border-[#eee9e1] bg-white shadow-[0_12px_34px_-28px_rgba(47,39,30,0.35)]">
            <div className="px-4 pt-4 sm:px-6 sm:pt-6">
              <div className="relative mx-auto aspect-[4/3] w-full max-w-[440px] overflow-hidden rounded-[18px] bg-[#f7f5ef]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={selectedImage.src} alt={selectedImage.alt} decoding="async" className="absolute inset-0 size-full object-cover object-center transition-transform duration-300" />
                <span className="absolute left-4 top-4 flex size-6 items-center justify-center rounded-[5px] border border-white/90 bg-white/90">
                  <span
                    className={`size-2.5 rounded-full ${item.isVegetarian ? "bg-[#4e8c52]" : "bg-[#c75a4c]"
                      }`}
                  />
                </span>
              </div>
              <div
                role="group"
                aria-label={`${item.name} photos`}
                className="mx-auto mt-3 flex max-w-[440px] gap-2"
              >
                {item.images.map((image, index) => (
                  <button
                    key={image.src}
                    type="button"
                    aria-label={`Show photo ${index + 1}: ${image.alt}`}
                    aria-pressed={selectedImageIndex === index}
                    onClick={() => setSelectedImageIndex(index)}
                    className={`relative size-14 shrink-0 overflow-hidden rounded-lg border-2 bg-[#f7f5ef] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044] ${selectedImageIndex === index
                        ? "border-[#df6044]"
                        : "border-transparent hover:border-[#df6044]/40"
                      }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image.src} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover object-center" />
                  </button>
                ))}
              </div>
            </div>
            <div className="p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-xl font-semibold tracking-[-0.04em] text-[#29251f] sm:text-2xl">
                    {item.name}
                  </h3>
                </div>
                <span className="rounded-full bg-[#f7f5ef] px-3 py-1.5 text-[10px] font-semibold text-[#625b51]">
                  {item.isVegetarian ? "Vegetarian" : "Non-vegetarian"}
                </span>
              </div>
              <p className="mt-5 text-sm leading-6 text-[#766c60]">
                {item.description}
              </p>
              <div className="mt-6 grid gap-3 border-t border-[#f1eee8] pt-5 sm:grid-cols-3">
                <div>
                  <p className="text-[9px] font-bold tracking-[0.12em] text-[#968d82]">
                    PREPARED FRESH
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#514a40]">
                    Made to order
                  </p>
                </div>
                <div>
                  <p className="text-[9px] font-bold tracking-[0.12em] text-[#968d82]">
                    RESTAURANT RATING
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#514a40]">
                    <span className="text-[#ad7b2e]">★</span> {foodRating.toFixed(1)}
                  </p>
                </div>
              </div>
            </div>
          </article>
        </section>

        <aside
          aria-labelledby="buy-box-heading"
          className="rounded-[22px] border border-[#eae5dc] bg-white p-5 shadow-[0_12px_34px_-28px_rgba(47,39,30,0.35)] lg:sticky lg:top-28 lg:mt-[66px] lg:p-6"
        >
          {confirmation ? (
            <div aria-live="polite">
              <span className="flex size-12 items-center justify-center rounded-full bg-[#eaf1e4] text-xl text-[#54734c]">
                ✓
              </span>
              <p className="mt-4 text-[10px] font-bold tracking-[0.15em] text-[#54734c]">
                ORDER SAVED
              </p>
              <h2 className="mt-2 text-xl font-semibold tracking-[-0.04em] text-[#29251f]">
                Your order is on its way to the kitchen.
              </h2>
              <p className="mt-1 text-[11px] font-semibold text-[#54734c]">
                Reference {confirmation.reference}
              </p>
              <div className="mt-4 border-y border-[#f1eee8] py-4">
                <p className="text-xs font-semibold text-[#29251f]">{item.name}</p>
                <p className="mt-1 text-[11px] text-[#81786d]">
                  Quantity: {confirmation.quantity}
                </p>
                <p className="mt-2 text-xs text-[#625b51]">
                  {restaurant.name} · {confirmation.paymentMethod}
                </p>
              </div>
              <p className="mt-4 flex justify-between text-sm font-bold text-[#29251f]">
                <span>Order total</span>
                <span>{formatPrice(confirmation.total)}</span>
              </p>
              <p className="mt-3 rounded-xl bg-[#f7f5ef] px-3 py-2 text-[10px] leading-4 text-[#81786d]">
                Your order has been saved to your account.
              </p>
              <button
                type="button"
                onClick={() => router.push("/orders")}
                className="mt-4 min-h-11 w-full rounded-full bg-[#29251f] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#df6044] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044]"
              >
                View your orders
              </button>
              <button
                type="button"
                onClick={() => setConfirmation(null)}
                className="mt-5 min-h-11 w-full rounded-full border border-[#eae5dc] px-4 text-xs font-semibold text-[#514a40] transition-colors hover:border-[#df6044]/40 hover:text-[#df6044] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044]"
              >
                Back to item
              </button>
            </div>
          ) : (
            <>
              {hasActiveOffer(restaurant.offer) ? (
                <p className="mb-2 text-[10px] font-bold tracking-[0.16em] text-[#df6044]">
                  {restaurant.offer?.trim()}
                </p>
              ) : null}
              <h2
                id="buy-box-heading"
                className="text-lg font-semibold tracking-[-0.03em] text-[#29251f]"
              >
                {item.name}
              </h2>
              <p className="mt-4 text-2xl font-semibold tracking-[-0.05em] text-[#29251f]">
                {formatPrice(item.price)}
              </p>
              <p className="mt-1 text-[10px] text-[#968d82]">
                Taxes and fees calculated below
              </p>

              <div className="mt-5 space-y-3 border-t border-[#f1eee8] pt-4 text-xs">
                <p className="leading-5 text-[#625b51]">
                  Prepared fresh by {restaurant.name}
                </p>
                <p className={`font-semibold ${isOutOfStock ? "text-[#b74e3d]" : "text-[#54734c]"}`}>
                  {isOutOfStock ? "Out of stock" : `${restaurant.stocks} available`}
                </p>
              </div>

              <fieldset className="mt-5">
                <legend className="text-[11px] font-semibold text-[#514a40]">
                  Quantity
                </legend>
                <div
                  className="mt-1.5 flex min-h-11 w-fit items-center overflow-hidden rounded-full border border-[#eae5dc] bg-[#fffdf9]"
                >
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => changeQuantity(-1)}
                    disabled={quantity === 1}
                    className="flex size-11 items-center justify-center text-lg font-medium text-[#514a40] transition-colors hover:bg-[#f7f5ef] disabled:cursor-not-allowed disabled:text-[#c7c0b7] focus-visible:outline-2 focus-visible:outline-[#df6044]"
                  >
                    −
                  </button>
                  <span
                    aria-live="polite"
                    aria-atomic="true"
                    className="min-w-10 text-center text-sm font-semibold text-[#29251f]"
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => changeQuantity(1)}
                    disabled={quantity >= Math.min(quantityLimit, restaurant.stocks)}
                    className="flex size-11 items-center justify-center text-lg font-medium text-[#514a40] transition-colors hover:bg-[#f7f5ef] disabled:cursor-not-allowed disabled:text-[#c7c0b7] focus-visible:outline-2 focus-visible:outline-[#df6044]"
                  >
                    +
                  </button>
                </div>
              </fieldset>

              <button
                type="button"
                onClick={startCheckout}
                disabled={isOutOfStock}
                className="mt-2 min-h-11 w-full rounded-full bg-[#df6044] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#cc5037] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044] cursor-pointer disabled:cursor-not-allowed disabled:bg-[#aaa49a]"
              >
                {isOutOfStock ? "Out of stock" : "Buy now"}
              </button>

              <div className="mt-5 border-t border-[#f1eee8] pt-4">
                <h3 className="text-xs font-semibold text-[#29251f]">Price details</h3>
                <dl className="mt-3 space-y-2 text-[11px]">
                  <div className="flex justify-between gap-3 text-[#81786d]">
                    <dt>
                      {item.name} × {quantity}
                    </dt>
                    <dd>{formatPrice(subtotal)}</dd>
                  </div>
                  <div className="flex justify-between gap-3 text-[#81786d]">
                    <dt>Delivery fee</dt>
                    <dd className={deliveryFee === 0 ? "font-semibold text-[#54734c]" : ""}>
                      {deliveryFee === 0 ? "FREE" : formatPrice(deliveryFee)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 text-[#81786d]">
                    <dt>Platform fee</dt>
                    <dd>{formatPrice(platformFee)}</dd>
                  </div>
                  <div className="flex justify-between gap-3 border-t border-[#f1eee8] pt-2 text-xs font-bold text-[#29251f]">
                    <dt>Order total</dt>
                    <dd>{formatPrice(total)}</dd>
                  </div>
                </dl>
              </div>

              {isCheckoutOpen && (
                <form
                  onSubmit={placeOrder}
                  className="mt-5 border-t border-[#f1eee8] pt-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold tracking-[0.15em] text-[#df6044]">
                        ALMOST THERE
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsCheckoutOpen(false)}
                      aria-label="Close delivery details"
                      className="flex size-8 items-center justify-center rounded-full text-lg text-[#81786d] hover:bg-[#f7f5ef] focus-visible:outline-2 focus-visible:outline-[#df6044]"
                    >
                      ×
                    </button>
                  </div>
                  <fieldset className="mt-4">
                    <legend className="text-[11px] font-semibold text-[#514a40]">
                      Payment method
                    </legend>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      
                      {(["Cash on delivery"] as const).map((method) => (
                        <label
                          key={method}
                          className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border px-2.5 text-[10px] font-medium transition-colors ${paymentMethod === method
                              ? "border-[#df6044]/50 bg-[#fff8f4] text-[#b74e3d]"
                              : "border-[#eae5dc] text-[#625b51]"
                            }`}
                        >
                          <input
                            type="radio"
                            name="payment"
                            value={method}
                            checked={paymentMethod === method}
                            onChange={() => setPaymentMethod(method)}
                            className="accent-[#df6044]"
                          />
                          {method}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <button
                    type="submit"
                    disabled={isSubmittingOrder}
                    className="mt-5 min-h-12 w-full rounded-full bg-[#29251f] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#df6044] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044]"
                  >
                    {isSubmittingOrder ? "Saving order…" : `Place order · ${formatPrice(total)}`}
                  </button>
                  {orderError ? <p role="alert" className="mt-3 text-[11px] leading-4 text-[#b74e3d]">{orderError}</p> : null}
                  <p className="mt-2 text-center text-[9px] leading-4 text-[#968d82]">
                    Payment processing is not connected yet.
                  </p>
                </form>
              )}
            </>
          )}
        </aside>
      </div>

      <section
        aria-labelledby="reviews-heading"
        className="rounded-[24px] border border-[#eee9e1] bg-white p-5 shadow-[0_12px_34px_-28px_rgba(47,39,30,0.25)] sm:p-7"
      >
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#f1eee8] pb-5">
          <div>
            <p className="text-[10px] font-bold tracking-[0.17em] text-[#df6044]">
              YOUR TASTE MATTERS
            </p>
            <h2
              id="reviews-heading"
              className="mt-2 text-xl font-semibold tracking-[-0.05em] text-[#29251f] sm:text-2xl"
            >
              Reviews for {item.name}
            </h2>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold text-[#29251f]">
              {averageRating === null ? "—" : averageRating.toFixed(1)}
              {averageRating !== null && (
                <span className="ml-1 text-[#ad7b2e]" aria-label="stars">
                  ★
                </span>
              )}
            </p>
            <p className="mt-1 text-[10px] text-[#81786d]">
              {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
            </p>
          </div>
        </div>

        <div className="grid gap-7 pt-5 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.8fr)] lg:gap-10">
          <div>
            <h3 className="text-sm font-semibold text-[#29251f]">
              What people are saying
            </h3>
            {reviews.length === 0 ? (
              <p className="mt-3 rounded-2xl bg-[#f7f5ef] px-4 py-5 text-xs leading-5 text-[#81786d]">
                No reviews yet. Be the first to share what you thought of this
                dish.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {reviews.map((review) => (
                  <li key={review.id} className="py-4 px-5 first:pt-1  border border-gray-300 rounded-md">
                    <p className="mt-2 text-[15px] font-bold text-[#000] first-letter:uppercase">
                      {review.username}
                    </p>
                    <p
                      className="text-sm tracking-[0.12em] text-[#ad7b2e]"
                      aria-label={`${review.rating} out of 5 stars`}
                    >
                      {"★".repeat(review.rating)}
                      <span className="text-[#e7e0d4]">
                        {"★".repeat(5 - review.rating)}
                      </span>
                    </p>
                    <p className="mt-2 text-xs leading-5 text-[#625b51]">
                      {review.comment}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form onSubmit={submitReview} className="lg:border-l lg:border-[#f1eee8] lg:pl-8">
            <h3 className="text-sm font-semibold text-[#29251f]">
              Rate this dish
            </h3>
            <fieldset className="mt-3">
              <legend className="text-[11px] font-medium text-[#81786d]">
                Choose a rating from 1 to 5 stars
              </legend>
              <div className="mt-2 flex gap-1" role="group" aria-label="Dish rating">
                {[1, 2, 3, 4, 5].map((rating) => (
                  <button
                    key={rating}
                    type="button"
                    aria-label={`${rating} ${rating === 1 ? "star" : "stars"}`}
                    aria-pressed={selectedRating === rating}
                    onClick={() => {
                      setSelectedRating(rating);
                      setReviewError("");
                    }}
                    className={`flex size-10 items-center justify-center rounded-lg cursor-pointer text-2xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044] ${rating <= selectedRating
                        ? "text-[#d59b38]"
                        : "text-[#d9d2c7] hover:text-[#d59b38]"
                      }`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </fieldset>
            <label
              htmlFor="item-review"
              className="mt-4 block text-[11px] font-semibold text-[#514a40]"
            >
              Tell us what you thought
              <textarea
                id="item-review"
                name="review"
                required
                minLength={8}
                maxLength={500}
                rows={4}
                value={reviewComment}
                onChange={(event) => {
                  setReviewComment(event.target.value);
                  setReviewError("");
                }}
                placeholder={`How was the ${item.name}?`}
                className="mt-1.5 w-full resize-y rounded-xl border border-[#eae5dc] bg-[#fffdf9] px-3 py-2.5 text-xs font-normal leading-5 text-[#29251f] outline-none transition placeholder:text-[#b2a99d] focus:border-[#df6044]/60 focus:ring-4 focus:ring-[#df6044]/10"
              />
            </label>
            <p className="mt-1 text-right text-[10px] text-[#968d82]">
              {reviewComment.length}/500
            </p>
            {reviewError && (
              <p role="alert" className="mt-2 text-[11px] font-medium text-[#b74e3d]">
                {reviewError}
              </p>
            )}
            {reviewNotice && (
              <p role="status" className="mt-2 text-[11px] font-medium text-[#54734c]">
                {reviewNotice}
              </p>
            )}
            <button
              type="submit"
              disabled={isSubmittingReview}
              className="mt-4 cursor-pointer min-h-11 w-full rounded-full bg-[#29251f] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#df6044] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044] sm:w-auto"
            >
              {isSubmittingReview ? "Submitting…" : "Submit review"}
            </button>
            <p className="mt-3 text-[10px] leading-4 text-[#968d82]">
              Sign in to publish your review for this dish.
            </p>
          </form>
        </div>
      </section>
    </div>
  );
}
