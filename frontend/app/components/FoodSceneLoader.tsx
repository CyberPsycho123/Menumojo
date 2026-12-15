"use client";

import dynamic from "next/dynamic";

const FoodHeroScene = dynamic(() => import("./FoodHeroScene"), {
  ssr: false,
  loading: () => (
    <div aria-hidden="true" className="absolute inset-0 grid place-items-center">
      <div className="size-[52%] animate-pulse rounded-full bg-[#ef7956]/10 blur-3xl" />
    </div>
  ),
});

export default function FoodSceneLoader() {
  return <FoodHeroScene />;
}
