"use client";

import type { JSX } from "react";
import { useRestaurant } from "./RestaurantProvider";

export default function RestaurantAuthNotice(): JSX.Element | null {
  const { error } = useRestaurant();
  const needsSignIn = error.toLowerCase().includes("sign in") || error.toLowerCase().includes("invalid authentication");

  if (!needsSignIn) return null;

  return (
    <div role="alert" className="flex flex-col gap-3 border-b border-[#ead5a8] bg-[#fff8e8] px-5 py-3 text-xs text-[#71582b] sm:flex-row sm:items-center sm:justify-between sm:px-8">
      <p>Your owner session is missing or expired. Sign in to manage your restaurant.</p>
      <a href="/login" className="inline-flex min-h-9 items-center justify-center rounded-lg bg-[#385943] px-4 font-semibold text-white transition hover:bg-[#294732]">
        Owner sign in
      </a>
    </div>
  );
}
