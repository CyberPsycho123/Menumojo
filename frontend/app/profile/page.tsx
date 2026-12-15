"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../components/Navbar";
import { backendConfig } from "../config/connection";
import { getIndianDistricts, indianStates } from "../data/india-locations";
import GoogleMap from "../components/GoogleMap";

type Profile = {
  username: string;
  email: string;
  phonenumber: string;
  address: string;
  pincode: string;
  state: string;
  district: string;
};

type ProfileResponse = {
  success?: boolean;
  message?: string;
  user?: Profile;
};

const emptyProfile: Profile = {
  username: "",
  email: "",
  phonenumber: "",
  address: "",
  pincode: "",
  state: "",
  district: "",
};

const inputClassName =
  "mt-2 h-12 w-full rounded-xl border border-[#e9e4dc] bg-[#fffdf9] px-3.5 text-sm text-[#29251f] outline-none transition placeholder:text-[#aaa196] focus:border-[#df6044]/60 focus:bg-white focus:ring-4 focus:ring-[#df6044]/10";

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);

  const selectedState = indianStates.find((state) => state.name === profile.state);
  const districts = selectedState ? getIndianDistricts(selectedState) : [];

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile(): Promise<void> {
      if (!backendConfig.server) {
        setMessage("Backend URL is not configured.");
        setMessageIsError(true);
        setIsLoading(false);
        return;
      }

      try {
        const response = await fetch(`${backendConfig.server}/userauth/profile`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (response.status === 401) {
          router.replace("/login");
          return;
        }
        const data: ProfileResponse = await response.json();
        if (!response.ok || !data.success || !data.user) {
          throw new Error(data.message ?? "Unable to load your profile.");
        }
        setProfile(data.user);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setMessage(error instanceof Error ? error.message : "Unable to load your profile.");
          setMessageIsError(true);
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadProfile();
    return () => controller.abort();
  }, [router]);

  function updateField(field: keyof Profile, value: string): void {
    setProfile((current) => ({
      ...current,
      [field]: value,
      ...(field === "state" ? { district: "" } : {}),
    }));
    setMessage("");
  }

  function updateLocation(location: { address: string; state: string; district: string }): void {
    setProfile((current) => ({ ...current, ...location }));
    setMessage("");
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (isSaving) return;

    if (!profile.address.trim() || !profile.state.trim() || !profile.district.trim()) {
      setMessage("Choose a map result that includes the address, state, and district.");
      setMessageIsError(true);
      return;
    }

    if (newPassword || confirmNewPassword || currentPassword) {
      if (newPassword.length < 8 || newPassword.length > 128) {
        setMessage("New password must be between 8 and 128 characters.");
        setMessageIsError(true);
        return;
      }
      if (newPassword !== confirmNewPassword) {
        setMessage("New passwords do not match.");
        setMessageIsError(true);
        return;
      }
      if (!currentPassword) {
        setMessage("Enter your current password to change it.");
        setMessageIsError(true);
        return;
      }
    }

    if (!backendConfig.server) {
      setMessage("Backend URL is not configured.");
      setMessageIsError(true);
      return;
    }

    setIsSaving(true);
    setMessage("");
    try {
      const body: Record<string, string> = { ...profile };
      if (newPassword) {
        body.currentPassword = currentPassword;
        body.newPassword = newPassword;
        body.confirmNewPassword = confirmNewPassword;
      }

      const response = await fetch(`${backendConfig.server}/userauth/profile`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data: ProfileResponse = await response.json();
      if (!response.ok || !data.success || !data.user) {
        throw new Error(data.message ?? "Unable to update your profile.");
      }
      setProfile(data.user);
      window.dispatchEvent(new CustomEvent("menumojo-profile-updated", {
        detail: { username: data.user.username },
      }));
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setMessage(data.message ?? "Profile updated successfully.");
      setMessageIsError(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to update your profile.");
      setMessageIsError(true);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className="min-h-[calc(100vh-76px)] bg-[#f5f2eb] px-4 py-10 text-[#29251f] sm:px-6 sm:py-12">
        <section className="mx-auto max-w-3xl rounded-3xl border border-white bg-white p-6 shadow-[0_25px_70px_-40px_rgba(47,39,30,0.35)] sm:p-10">
          <p className="text-[10px] font-bold tracking-[0.18em] text-[#df6044]">YOUR ACCOUNT</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.05em]">Profile settings</h1>
          <p className="mt-2 text-sm leading-6 text-[#81786d]">Update the details you added when creating your account.</p>

          {isLoading ? (
            <div aria-hidden="true" className="mt-8 animate-pulse space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                {Array.from({ length: 6 }, (_, index) => <div key={index} className="h-[68px] rounded-xl bg-[#f1eee8]" />)}
              </div>
            </div>
          ) : (
            <form onSubmit={saveProfile} className="mt-8 space-y-8">
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="text-xs font-semibold text-[#514a40]">
                  Username
                  <input value={profile.username} onChange={(event) => updateField("username", event.target.value)} minLength={3} maxLength={20} pattern="[a-zA-Z0-9]+([._][a-zA-Z0-9]+)*" autoComplete="username" required className={inputClassName} />
                </label>
                <label className="text-xs font-semibold text-[#514a40]">
                  Phone number
                  <input type="tel" inputMode="numeric" value={profile.phonenumber} onChange={(event) => updateField("phonenumber", event.target.value.replace(/\D/g, "").slice(0, 10))} pattern="[6-9][0-9]{9}" maxLength={10} autoComplete="tel-national" required className={inputClassName} />
                </label>
                <label className="text-xs font-semibold text-[#514a40]">
                  PIN code
                  <input inputMode="numeric" value={profile.pincode} onChange={(event) => updateField("pincode", event.target.value.replace(/\D/g, "").slice(0, 6))} pattern="[1-9][0-9]{5}" maxLength={6} autoComplete="postal-code" required className={inputClassName} />
                </label>
                <div className="sm:col-span-2">
                  <p className="text-xs font-semibold text-[#514a40]">Choose your delivery location</p>
                  <div className="mt-2"><GoogleMap onLocationSelect={updateLocation} /></div>
                  <div role="status" aria-live="polite" className={`mt-3 min-h-12 rounded-xl border px-4 py-3 text-sm leading-6 ${profile.address ? "border-[#d8e3d4] bg-[#f5f8f2] text-[#354d39]" : "border-dashed border-[#e3ddd3] bg-[#faf8f3] text-[#938b7f]"}`}>
                    {profile.address || "Your selected address will appear here."}
                  </div>
                </div>
                <label className="text-xs font-semibold text-[#514a40]">
                  State / union territory
                  <select value={profile.state} autoComplete="address-level1" required disabled className={inputClassName}>
                    <option value="">Choose a map location</option>
                    {profile.state && !indianStates.some((state) => state.name === profile.state) ? <option value={profile.state}>{profile.state}</option> : null}
                    {indianStates.map((state) => <option key={state.code} value={state.name}>{state.name}{state.type === "UT" ? " (UT)" : ""}</option>)}
                  </select>
                </label>
                <label className="text-xs font-semibold text-[#514a40]">
                  District
                  <select value={profile.district} disabled autoComplete="address-level2" required className={inputClassName}>
                    <option value="">Choose a map location</option>
                    {profile.district && !districts.some((district) => district.name === profile.district) ? <option value={profile.district}>{profile.district}</option> : null}
                    {districts.map((district) => <option key={district.code} value={district.name}>{district.name}</option>)}
                  </select>
                </label>
              </div>

              <fieldset className="rounded-2xl border border-[#eee9e1] p-5 sm:p-6">
                <legend className="px-2 text-sm font-semibold text-[#39342e]">Change password (optional)</legend>
                <p className="mb-4 text-xs leading-5 text-[#81786d]">Enter your current password before choosing a new one.</p>
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="text-xs font-semibold text-[#514a40]">
                    Current password
                    <input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" className={inputClassName} />
                  </label>
                  <label className="text-xs font-semibold text-[#514a40]">
                    New password
                    <input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={8} maxLength={128} autoComplete="new-password" className={inputClassName} />
                  </label>
                  <label className="text-xs font-semibold text-[#514a40]">
                    Confirm new password
                    <input type="password" value={confirmNewPassword} onChange={(event) => setConfirmNewPassword(event.target.value)} maxLength={128} autoComplete="new-password" className={inputClassName} />
                  </label>
                </div>
              </fieldset>

              {message ? (
                <p role={messageIsError ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm leading-6 ${messageIsError ? "border border-[#f1c7bd] bg-[#fff3f0] text-[#a74434]" : "border border-[#d6e4cc] bg-[#f1f7ed] text-[#45663d]"}`}>
                  {message}
                </p>
              ) : null}

              <button type="submit" disabled={isSaving} className="flex h-12 w-full items-center justify-center rounded-full bg-[#df6044] px-6 text-sm font-semibold text-white shadow-[0_8px_20px_-10px_rgba(223,96,68,0.8)] transition hover:-translate-y-0.5 hover:bg-[#ca5038] disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto">
                {isSaving ? "Saving changes…" : "Save changes"}
              </button>
            </form>
          )}
        </section>
      </main>
    </>
  );
}
