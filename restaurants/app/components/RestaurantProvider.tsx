"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type JSX, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { backendConfig } from "../config/connection";
import type { RestaurantRecord } from "../data/dashboard";

export type RestaurantInput = Omit<RestaurantRecord, "_id" | "email" | "name" | "district" | "state" | "rating" | "Revenue">;
export type OwnerProfile = {
  username: string;
  email: string;
  restaurant_name: string;
  phonenumber: string;
  address: string;
  pincode: string;
  state: string;
  district: string;
};

type RestaurantContextValue = {
  restaurant: RestaurantRecord | null;
  menuItems: RestaurantRecord[];
  owner: OwnerProfile | null;
  isLoading: boolean;
  error: string;
  saveRestaurant: (input: RestaurantInput, selectedImages?: Array<File | null>) => Promise<RestaurantRecord>;
  saveMenuItem: (input: RestaurantInput, selectedImages?: Array<File | null>, menuItemId?: string) => Promise<RestaurantRecord>;
  removeMenuItem: (menuItemId: string) => Promise<void>;
  removeRestaurant: () => Promise<void>;
  updateOwnerProfile: (input: OwnerProfile) => Promise<OwnerProfile>;
};

type ApiResponse = {
  success?: boolean;
  authenticated?: boolean;
  message?: string;
  restaurant?: RestaurantRecord | null;
  items?: Array<{ _id: string; restaurantId: string; offer: string; food: RestaurantRecord["food"]; stocks: number }>;
  item?: { _id: string; restaurantId: string; offer: string; food: RestaurantRecord["food"]; stocks: number };
  owner?: OwnerProfile;
};

function isRestaurantRecord(value: unknown): value is RestaurantRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<RestaurantRecord>;
  const food = record.food;
  return typeof record._id === "string" &&
    typeof record.email === "string" &&
    typeof record.name === "string" && record.name.trim().length > 0 &&
    typeof record.district === "string" &&
    typeof record.state === "string" &&
    typeof record.rating === "number" && Number.isFinite(record.rating) &&
    typeof record.stocks === "number" && Number.isFinite(record.stocks) &&
    !!food && typeof food === "object" &&
    typeof food.name === "string" && food.name.trim().length > 0 &&
    typeof food.description === "string" &&
    Array.isArray(food.images) && food.images.length > 0 && food.images.every((image) =>
      !!image && typeof image.src === "string" && typeof image.alt === "string",
    ) &&
    typeof food.price === "number" && Number.isFinite(food.price) &&
    typeof food.isVegetarian === "boolean";
}

const RestaurantContext = createContext<RestaurantContextValue | null>(null);

export function RestaurantProvider({ children }: { children: ReactNode }): JSX.Element {
  const pathname = usePathname();
  const [restaurant, setRestaurant] = useState<RestaurantRecord | null>(null);
  const [menuItems, setMenuItems] = useState<RestaurantRecord[]>([]);
  const [owner, setOwner] = useState<OwnerProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (pathname === "/login" || pathname === "/signup" || pathname === "/verify") {
      return;
    }
    const controller = new AbortController();
    async function loadRestaurant(): Promise<void> {
      if (!backendConfig.server) {
        setError("Restaurant service is not configured. Set NEXT_PUBLIC_SERVER_URL and restart the app.");
        setIsLoading(false);
        return;
      }
      try {
        const authResponse = await fetch(`${backendConfig.server}/ownerauth/authenticated`, {
            method: "GET",
            credentials: "include",
            signal: controller.signal,
        });
        const authData: ApiResponse = await authResponse.json();
        if (!authResponse.ok || !authData.success || !authData.authenticated || !authData.owner) {
          if (authResponse.status === 401) {
            window.location.replace("/login");
            return;
          }
          throw new Error(authData.message ?? "Unable to verify your owner session.");
        }
        setOwner(authData.owner);

        const response = await fetch(`${backendConfig.server}/restaurant`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (response.status === 401) {
          window.location.replace("/login");
          return;
        }
        const data: ApiResponse = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message ?? (response.status === 401 ? "Sign in to your MenuMojo account to manage your restaurant." : "Unable to load your restaurant."));
        }
        const restaurantRecord = isRestaurantRecord(data.restaurant) ? data.restaurant : null;
        setRestaurant(restaurantRecord);
        if (restaurantRecord) {
          const itemsResponse = await fetch(`${backendConfig.server}/restaurant/items`, {
            credentials: "include",
            signal: controller.signal,
          });
          const itemsData: ApiResponse = await itemsResponse.json();
          if (itemsResponse.ok && itemsData.success && Array.isArray(itemsData.items)) {
            setMenuItems(itemsData.items.map((item) => ({
              ...restaurantRecord,
              _id: item._id,
              offer: item.offer as RestaurantRecord["offer"],
              food: item.food,
              stocks: item.stocks,
              menuItemId: item._id,
              isMenuItem: true,
            })));
          }
        } else {
          setMenuItems([]);
        }
        setError("");
      } catch (loadError) {
        if (!(loadError instanceof DOMException && loadError.name === "AbortError")) {
          setError(loadError instanceof Error ? loadError.message : "Unable to load your restaurant.");
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }
    void loadRestaurant();
    return () => controller.abort();
  }, [pathname]);

  useEffect(() => {
    if (pathname === "/login" || pathname === "/signup" || pathname === "/verify" || !backendConfig.server) return;

    const controller = new AbortController();
    let isRefreshing = false;

    async function refreshInventory(): Promise<void> {
      if (isRefreshing || document.visibilityState === "hidden") return;
      isRefreshing = true;
      try {
        const response = await fetch(`${backendConfig.server}/restaurant`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (response.status === 401) {
          window.location.replace("/login");
          return;
        }
        const data: ApiResponse = await response.json();
        if (!response.ok || !data.success) return;

        const restaurantRecord = isRestaurantRecord(data.restaurant) ? data.restaurant : null;
        setRestaurant(restaurantRecord);
        if (!restaurantRecord) {
          setMenuItems([]);
          return;
        }

        const itemsResponse = await fetch(`${backendConfig.server}/restaurant/items`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (itemsResponse.status === 401) {
          window.location.replace("/login");
          return;
        }
        const itemsData: ApiResponse = await itemsResponse.json();
        if (itemsResponse.ok && itemsData.success && Array.isArray(itemsData.items)) {
          setMenuItems(itemsData.items.map((item) => ({
            ...restaurantRecord,
            _id: item._id,
            offer: item.offer as RestaurantRecord["offer"],
            food: item.food,
            stocks: item.stocks,
            menuItemId: item._id,
            isMenuItem: true,
          })));
        }
      } catch {
        // Keep the last known inventory visible until the next refresh succeeds.
      } finally {
        isRefreshing = false;
      }
    }

    const refreshOnFocus = (): void => {
      void refreshInventory();
    };
    const interval = window.setInterval(refreshOnFocus, 60_000);
    window.addEventListener("focus", refreshOnFocus);
    document.addEventListener("visibilitychange", refreshOnFocus);

    return () => {
      controller.abort();
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshOnFocus);
      document.removeEventListener("visibilitychange", refreshOnFocus);
    };
  }, [pathname]);

  const saveRestaurant = useCallback(async (input: RestaurantInput, selectedImages: Array<File | null> = []): Promise<RestaurantRecord> => {
    if (!backendConfig.server) throw new Error("Restaurant service is not configured.");
    const formData = new FormData();
    let uploadIndex = 0;
    const details = {
      ...input,
      food: {
        ...input.food,
        images: input.food.images.map((image, index) => {
          const file = selectedImages[index];
          if (!file) return image;
          formData.append("images", file);
          return { alt: image.alt, uploadIndex: uploadIndex++ };
        }),
      },
    };
    formData.append("details", JSON.stringify(details));
    const response = await fetch(`${backendConfig.server}/restaurant`, {
      method: restaurant ? "PATCH" : "POST",
      credentials: "include",
      body: formData,
    });
    const data: ApiResponse = await response.json();
    if (!response.ok || !data.success || !data.restaurant) {
      const message = data.message ?? "Unable to save your restaurant.";
      setError(message);
      throw new Error(message);
    }
    setRestaurant(data.restaurant);
    setError("");
    return data.restaurant;
  }, [restaurant]);

  const removeRestaurant = useCallback(async (): Promise<void> => {
    if (!backendConfig.server) throw new Error("Restaurant service is not configured.");
    const response = await fetch(`${backendConfig.server}/restaurant`, {
      method: "DELETE",
      credentials: "include",
    });
    const data: ApiResponse = await response.json();
    if (!response.ok || !data.success) {
      const message = data.message ?? "Unable to remove your restaurant listing.";
      setError(message);
      throw new Error(message);
    }
    setRestaurant(null);
    setMenuItems([]);
    setError("");
  }, []);

  const saveMenuItem = useCallback(async (input: RestaurantInput, selectedImages: Array<File | null> = [], menuItemId?: string): Promise<RestaurantRecord> => {
    if (!backendConfig.server) throw new Error("Restaurant service is not configured.");
    const formData = new FormData();
    let uploadIndex = 0;
    const details = {
      ...input,
      food: {
        ...input.food,
        images: input.food.images.map((image, index) => {
          const file = selectedImages[index];
          if (!file) return image;
          formData.append("images", file);
          return { alt: image.alt, uploadIndex: uploadIndex++ };
        }),
      },
    };
    formData.append("details", JSON.stringify(details));
    const response = await fetch(`${backendConfig.server}/restaurant/items${menuItemId ? `/${menuItemId}` : ""}`, {
      method: menuItemId ? "PATCH" : "POST",
      credentials: "include",
      body: formData,
    });
    const data: ApiResponse = await response.json();
    if (!response.ok || !data.success || !data.item || !restaurant) {
      throw new Error(data.message ?? "Unable to save this menu item.");
    }
    const saved: RestaurantRecord = {
      ...restaurant,
      _id: data.item._id,
      offer: data.item.offer as RestaurantRecord["offer"],
      food: data.item.food,
      stocks: data.item.stocks,
      menuItemId: data.item._id,
      isMenuItem: true,
    };
    setMenuItems((current) => menuItemId
      ? current.map((item) => item.menuItemId === menuItemId ? saved : item)
      : [...current, saved]);
    return saved;
  }, [restaurant]);

  const removeMenuItem = useCallback(async (menuItemId: string): Promise<void> => {
    if (!backendConfig.server) throw new Error("Restaurant service is not configured.");
    const response = await fetch(`${backendConfig.server}/restaurant/items/${menuItemId}`, {
      method: "DELETE",
      credentials: "include",
    });
    const data: ApiResponse = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message ?? "Unable to remove this menu item.");
    setMenuItems((current) => current.filter((item) => item.menuItemId !== menuItemId));
  }, []);

  const updateOwnerProfile = useCallback(async (input: OwnerProfile): Promise<OwnerProfile> => {
    if (!backendConfig.server) throw new Error("Restaurant service is not configured.");
    const response = await fetch(`${backendConfig.server}/ownerauth/profile`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const data: ApiResponse = await response.json();
    if (!response.ok || !data.success || !data.owner) {
      const message = data.message ?? "Unable to update your owner profile.";
      setError(message);
      throw new Error(message);
    }
    setOwner(data.owner);
    setError("");
    return data.owner;
  }, []);

  const value = useMemo(() => ({ restaurant, menuItems, owner, isLoading, error, saveRestaurant, saveMenuItem, removeMenuItem, removeRestaurant, updateOwnerProfile }), [restaurant, menuItems, owner, isLoading, error, saveRestaurant, saveMenuItem, removeMenuItem, removeRestaurant, updateOwnerProfile]);
  return <RestaurantContext.Provider value={value}>{children}</RestaurantContext.Provider>;
}

export function useRestaurant(): RestaurantContextValue {
  const context = useContext(RestaurantContext);
  if (!context) throw new Error("useRestaurant must be used within RestaurantProvider.");
  return context;
}
