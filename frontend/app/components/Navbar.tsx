"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { memo, Suspense, useEffect, useState, type JSX } from "react";
import { getRestaurants, searchRestaurants, type Restaurant } from "../data/restaurants";
import { backendConfig } from "../config/connection";

type NavigationLink = {
  label: string;
  href: string;
};

const navigationLinks: NavigationLink[] = [
  { label: "Discover", href: "/home" },
  { label: "Offers", href: "/offers" },
  { label: "My orders", href: "/orders" },
];

const ProfileIcon = memo(function ProfileIcon(): JSX.Element {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
      <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.7" />
      <path d="M4.5 20c.5-3.7 3.2-5.8 7.5-5.8s7 2.1 7.5 5.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
});

const ProfileMenu = memo(function ProfileMenu({ username }: { username: string }): JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const router = useRouter();

  async function logout(): Promise<void> {
    if (isLoggingOut) return;
    if (!backendConfig.server) {
      setLogoutError("Backend URL is not configured.");
      return;
    }
    setIsLoggingOut(true);
    setLogoutError("");
    try {
      const response = await fetch(`${backendConfig.server}/userauth/deauthenticate`, {
        method: "POST",
        credentials: "include",
      });
      const data: { success?: boolean; message?: string } = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? "Unable to log out. Please try again.");
      }
      window.dispatchEvent(new Event("menumojo-logged-out"));
      setIsOpen(false);
      router.replace("/login");
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : "Unable to log out. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Open profile menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="flex size-10 items-center justify-center rounded-full border border-[#eee9e1] bg-white text-[#514a40] transition hover:border-[#df6044]/40 hover:text-[#df6044] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044]"
      >
        <ProfileIcon />
      </button>
      {isOpen ? (
        <div className="absolute right-0 top-[calc(100%+10px)] z-[70] w-56 rounded-2xl border border-[#eee9e1] bg-white p-2 shadow-[0_18px_45px_-18px_rgba(47,39,30,0.28)]">
          <p className="truncate px-3 py-2 text-sm font-semibold text-[#29251f]">{username}</p>
          <Link
            href="/profile"
            onClick={() => setIsOpen(false)}
            className="block rounded-xl px-3 py-2 text-sm text-[#81786d] transition hover:bg-[#f8f6f1] hover:text-[#df6044] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#df6044]"
          >
            Go to profile page
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            disabled={isLoggingOut}
            className="block w-full rounded-xl px-3 py-2 text-left text-sm font-medium text-[#b74e3d] transition hover:bg-[#fff3f0] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#df6044] disabled:cursor-wait disabled:opacity-60"
          >
            {isLoggingOut ? "Logging out…" : "Log out"}
          </button>
          {logoutError ? <p role="alert" className="px-3 py-2 text-xs leading-5 text-[#a74434]">{logoutError}</p> : null}
        </div>
      ) : null}
    </div>
  );
});

function NavbarSearch({
  className = "",
  resultsId,
}: {
  className?: string;
  resultsId: string;
}): JSX.Element {
  const [query, setQuery] = useState<string>("");
  const [showResults, setShowResults] = useState<boolean>(false);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const router = useRouter();
  const normalizedQuery = query.trim();
  const results = searchRestaurants(normalizedQuery, restaurants);

  useEffect(() => {
    let active = true;
    void getRestaurants().then((items) => {
      if (active) setRestaurants(items);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <form
      role="search"
      className={`relative ${className}`}
      onSubmit={(event) => {
        event.preventDefault();
        if (normalizedQuery) {
          router.push(`/search?q=${encodeURIComponent(normalizedQuery)}`);
          setShowResults(false);
        }
      }}
    >
      <label className="flex h-11 items-center gap-3 rounded-full border border-[#eee9e1] bg-[#f8f6f1] px-4 transition-colors focus-within:border-[#df6044]/50 focus-within:bg-white focus-within:ring-4 focus-within:ring-[#df6044]/10">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          className="size-[18px] shrink-0 text-[#91897d]"
        >
          <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="m16 16 4 4"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.8"
          />
        </svg>
        <input
          type="search"
          name="q"
          value={query}
          aria-label="Search dishes by food name"
          aria-controls={resultsId}
          placeholder="Search dishes..."
          onChange={(event) => {
            const nextQuery = event.target.value;
            setQuery(nextQuery);
            setShowResults(nextQuery.trim().length > 0);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setShowResults(false);
          }}
          className="min-w-0 flex-1 bg-transparent text-sm text-[#29251f] outline-none placeholder:text-[#a39b90]"
        />
      </label>

      {showResults && (
        <div
          id={resultsId}
          role="status"
          className="absolute left-0 right-0 top-[calc(100%+10px)] z-[60] overflow-hidden rounded-2xl border border-[#eee9e1] bg-white p-2 shadow-[0_18px_45px_-18px_rgba(47,39,30,0.28)]"
        >
          <p className="px-3 py-2 text-[10px] font-bold tracking-[0.14em] text-[#df6044]">
            {normalizedQuery ? "MATCHING DISHES" : "POPULAR DISHES NEAR YOU"}
          </p>
          {results.length > 0 ? (
            <ul>
              {results.map((item) => (
                <li
                  key={item._id}
                  className="rounded-xl transition-colors hover:bg-[#faf8f3]"
                >
                  <Link
                    href={`/search?q=${encodeURIComponent(item.food.name)}`}
                    onClick={() => setShowResults(false)}
                    className="block rounded-xl px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#df6044]"
                  >
                    <p className="text-sm font-semibold text-[#29251f]">{item.food.name}</p>
                    <p className="mt-0.5 text-[11px] text-[#81786d]">
                      {item.name}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-3 pb-3 text-xs leading-5 text-[#81786d]">
              No matches yet. Try another restaurant or dish.
            </p>
          )}
        </div>
      )}
    </form>
  );
}

function NavbarContent(): JSX.Element {
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [username, setUsername] = useState<string | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (!backendConfig.server) return;
    const controller = new AbortController();

    async function loadProfile(): Promise<void> {
      try {
        const response = await fetch(`${backendConfig.server}/userauth/authenticated`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (!response.ok) {
          if (response.status === 401) setUsername(null);
          return;
        }
        const data: { success?: boolean; user?: { username?: string } } = await response.json();
        if (data.success && data.user?.username) setUsername(data.user.username);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    void loadProfile();
    return () => controller.abort();
  }, [pathname]);

  useEffect(() => {
    const updateUsername = (event: Event) => {
      const updatedUsername = (event as CustomEvent<{ username?: string }>).detail?.username;
      if (updatedUsername) setUsername(updatedUsername);
    };
    window.addEventListener("menumojo-profile-updated", updateUsername);
    const clearUsername = () => {
      setUsername(null);
    };
    window.addEventListener("menumojo-logged-out", clearUsername);
    return () => {
      window.removeEventListener("menumojo-profile-updated", updateUsername);
      window.removeEventListener("menumojo-logged-out", clearUsername);
    };
  }, []);

  const isActiveLink = (href: string): boolean =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-50 border-b border-[#eae5dc] bg-[#fffdf9]/95 shadow-[0_8px_30px_-24px_rgba(47,39,30,0.28)] backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex min-h-[76px] items-center gap-5">
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#df6044] focus-visible:ring-offset-4"
            aria-label="MenuMojo home"
          >
            <span className="flex size-10 items-center justify-center rounded-[14px] bg-[#df6044] text-white shadow-[0_5px_12px_-5px_rgba(223,96,68,0.75)] transition-transform duration-200 group-hover:-rotate-3 group-hover:scale-105">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                className="size-[22px]"
              >
                <path
                  d="M5 4v6a3 3 0 0 0 6 0V4M8 4v16m8-16v16m0-16c2.2 2 3 4.1 3 6.3H16"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                />
              </svg>
            </span>
            <span className="leading-none">
              <span className="block text-[19px] font-extrabold tracking-[-0.055em] text-[#29251f]">
                Menu<span className="text-[#df6044]">Mojo</span>
              </span>
              <span className="mt-1.5 hidden text-[9px] font-semibold tracking-[0.18em] text-[#938b7f] sm:block">
                GOOD FOOD, GOOD MOOD
              </span>
            </span>
          </Link>

          <NavbarSearch
            resultsId="desktop-navbar-search-results"
            className="ml-auto hidden max-w-[430px] flex-1 md:block"
          />

          <nav aria-label="Main navigation" className="ml-auto hidden items-center gap-7 md:flex">
            {navigationLinks.map((link) => {
              const isActive = isActiveLink(link.href);

              return (
                <Link
                  key={link.label}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`text-[13px] font-semibold transition-colors hover:text-[#df6044] focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#df6044] ${
                    isActive ? "text-[#df6044]" : "text-[#625b51]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden shrink-0 items-center gap-2.5 md:flex">
            {username ? <ProfileMenu username={username} /> : null}
            {!username ? <Link
              href="/login"
              className="rounded-full px-4 py-2.5 text-[13px] font-semibold text-[#514a40] transition-colors hover:bg-[#f5f1ea] hover:text-[#29251f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044]"
            >
              Log in
            </Link> : null}
            {!username ? <Link
              href="/signup"
              className="rounded-full bg-[#29251f] px-[18px] py-2.5 text-[13px] font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#42392f] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044]"
            >
              Sign up
            </Link> : null}
          </div>

          {username ? <div className="ml-auto md:hidden"><ProfileMenu username={username} /></div> : null}

          <button
            type="button"
            aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setIsMenuOpen((open) => !open)}
            className="ml-auto flex size-10 shrink-0 items-center justify-center rounded-full border border-[#eee9e1] text-[#39332b] transition-colors hover:bg-[#f5f1ea] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df6044] md:hidden"
          >
            {isMenuOpen ? (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
                <path
                  d="m6 6 12 12M18 6 6 18"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.8"
                />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
                <path
                  d="M4 7h16M4 12h16M4 17h16"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.8"
                />
              </svg>
            )}
          </button>
        </div>

        <NavbarSearch resultsId="mobile-navbar-search-results" className="pb-3 md:hidden" />

        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className={`${isMenuOpen ? "block" : "hidden"} space-y-1 border-t border-[#eee9e1] py-3 md:hidden`}
        >
          {navigationLinks.map((link) => {
            const isActive = isActiveLink(link.href);

            return (
              <Link
                key={link.label}
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                onClick={() => setIsMenuOpen(false)}
                className={`block rounded-xl px-3 py-3 text-sm font-semibold transition-colors hover:bg-[#f5f1ea] ${
                  isActive ? "text-[#df6044]" : "text-[#514a40]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          {!username ? <div className="grid grid-cols-2 gap-2 pt-2">
            <Link
              href="/login"
              onClick={() => setIsMenuOpen(false)}
              className="rounded-full border border-[#e7e1d8] px-4 py-3 text-center text-sm font-semibold text-[#514a40] transition-colors hover:bg-[#f5f1ea]"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              onClick={() => setIsMenuOpen(false)}
              className="rounded-full bg-[#29251f] px-4 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-[#42392f]"
            >
              Sign up
            </Link>
          </div> : null}
          {username ? <div className="px-3 py-2 text-sm font-semibold text-[#29251f]">Signed in as {username}</div> : null}
        </nav>
      </div>
    </header>
  );
}

export default function Navbar(): JSX.Element {
  return (
    <Suspense fallback={<div className="h-[77px] border-b border-[#eae5dc] bg-[#fffdf9]" />}>
      <NavbarContent />
    </Suspense>
  );
}
