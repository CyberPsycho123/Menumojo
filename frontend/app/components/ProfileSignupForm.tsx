"use client";

import { useState, useEffect, type ChangeEvent, type FormEvent, type JSX } from "react";
import { getIndianDistricts, indianStates } from "../data/india-locations";
import { backendConfig } from "../config/connection";
import { useRouter } from "next/navigation";
import { account } from "../config/appwriteconfig";
import { ID } from "appwrite";
import Verify from "./verify";
import GoogleMap from "./GoogleMap";
import { readAuthResponse } from "../config/authResponse";

type ProfileField =
  | "username"
  | "email"
  | "phonenumber"
  | "address"
  | "pincode"
  | "state"
  | "district"
  | "password"
  | "confirmPassword";

type ProfileValues = Record<ProfileField, string>;
type ProfileErrors = Partial<Record<ProfileField, string>>;

const initialValues: ProfileValues = {
  username: "",
  email: "",
  phonenumber: "",
  address: "",
  pincode: "",
  state: "",
  district: "",
  password: "",
  confirmPassword: "",
};

const fieldClassName =
  "mt-2 h-12 w-full rounded-xl border border-[#e9e4dc] bg-[#fffdf9] px-3.5 text-sm text-[#29251f] outline-none transition placeholder:text-[#aaa196] focus:border-[#df6044]/60 focus:bg-white focus:ring-4 focus:ring-[#df6044]/10 disabled:cursor-not-allowed disabled:bg-[#f4f1eb] disabled:text-[#aaa196]";

function EyeIcon({ visible }: { visible: boolean }): JSX.Element {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
      <path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="1.7" />
      {visible ? <path d="m4 4 16 16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /> : null}
    </svg>
  );
}

function validateProfile(values: ProfileValues): ProfileErrors {

  const errors: ProfileErrors = {};
  const username = values.username.trim();
  const email = values.email.trim();
  const address = values.address.trim();


  if (
    username.length < 3 ||
    username.length > 20 ||
    !/^[a-zA-Z0-9]+(?:[._][a-zA-Z0-9]+)*$/.test(username)
  ) {
    errors.username =
      "Use 3–20 letters or numbers. Dots and underscores can separate words.";
  }

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    errors.email = "Enter a valid email address.";
  }

  if (!/^[6-9]\d{9}$/.test(values.phonenumber)) {
    errors.phonenumber =
      "Enter a valid 10-digit Indian mobile number starting with 6–9.";
  }

  if (
    address.length < 8 ||
    address.length > 120 ||
    !/[\p{L}\p{N}]/u.test(address) ||
    /[^\p{L}\p{M}\p{N}\s,./#'&()’-]/u.test(address)
  ) {
    errors.address =
      "Enter an address of 8–120 characters using letters, numbers, spaces, and common address punctuation.";
  }

  if (!/^[1-9]\d{5}$/.test(values.pincode)) {
    errors.pincode = "Enter a valid 6-digit Indian PIN code.";
  }

  if (values.password.length < 8 || values.password.length > 128) {
    errors.password = "Use a password between 8 and 128 characters.";
  }
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  const selectedState = indianStates.find(
    (state) => state.name === values.state,
  );
  if (!selectedState) {
    errors.state = "Choose a state or union territory.";
    errors.district = "Choose a state before selecting a district.";
  } else if (!values.district.trim()) {
    errors.district = "Choose a map result that includes its district.";
  }

  return errors;
}

export default function ProfileSignupForm(): JSX.Element {
  const router = useRouter();
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch(`${backendConfig.server}/userauth/authenticated`, {
          method: "GET",
          credentials: "include",
        });

        if (res.status === 401) {
          return;
        }


        if (!res.ok) {
          throw new Error("Failed to check authentication");
        }

        const data: { success?: boolean; message?: string } = await res.json();
        if (data.success) {
          router.replace("/logout");
        }
      } catch (error) {
        console.error("Error checking authentication:", error);
      }
    };

    checkAuth();
  }, []);
  const [values, setValues] = useState<ProfileValues>(initialValues);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submissionMessage, setSubmissionMessage] = useState<string>("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [pendingVerification, setPendingVerification] = useState<{ userId: string; tokenId: string; fields: Record<string, unknown> } | null>(null);

  const selectedState = indianStates.find(
    (state) => state.name === values.state,
  );
  const districts = selectedState
    ? getIndianDistricts(selectedState).sort((first, second) =>
      first.name.localeCompare(second.name),
    )
    : [];

  function updateField(
    field: ProfileField,
    value: string,
  ): void {
    setValues((currentValues) => ({
      ...currentValues,
      [field]: value,
      ...(field === "state" ? { district: "" } : {}),
    }));
    setErrors((currentErrors) => ({
      ...currentErrors,
      [field]: undefined,
      ...(field === "state" ? { district: undefined } : {}),
    }));
    setSubmitted(false);
    setSubmissionMessage("");
  }

  function updateLocation(location: { address: string; state: string; district: string }): void {
    setValues((currentValues) => ({ ...currentValues, ...location }));
    setErrors((currentErrors) => ({
      ...currentErrors,
      address: undefined,
      state: undefined,
      district: undefined,
    }));
    setSubmitted(false);
    setSubmissionMessage("");
  }

  function handleTextChange(
    event: ChangeEvent<HTMLInputElement>,
    field: ProfileField,
  ): void {
    const rawValue = event.target.value;
    const filteredValue =
      field === "username"
        ? rawValue.replace(/[^a-zA-Z0-9._]/g, "")
        : field === "email"
          ? rawValue.replace(/[^\w.!#$%&'*+/=?^`{|}~@-]/g, "")
          : field === "phonenumber" || field === "pincode"
            ? rawValue.replace(/\D/g, "").slice(0, field === "pincode" ? 6 : 10)
            : rawValue;

    updateField(field, filteredValue);
  }

  async function submitForm(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (isSubmitting) return;

    setHasAttemptedSubmit(true);

    const nextErrors = validateProfile(values);
    setErrors(nextErrors);
    setSubmitted(false);
    setSubmissionMessage("");

    if (Object.keys(nextErrors).length > 0) return;

    if (!backendConfig.server) {
      setSubmissionMessage(
        "Backend URL is not configured. Set NEXT_PUBLIC_SERVER_URL in frontend/.env.local, then restart Next.js.",
      );
      return;
    }


    setIsSubmitting(true);

    try {
      const fields = {
        username: values.username.trim(),
        email: values.email.trim().toLowerCase(),
        phonenumber: values.phonenumber.trim(),
        address: values.address.trim(),
        pincode: values.pincode.trim(),
        state: values.state.trim(),
        district: values.district.trim(),
        password: values.password,

      }
      const availabilityResponse = await fetch(`${backendConfig.server}/userauth/check-availability`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: fields.email,
          username: fields.username,
          phonenumber: fields.phonenumber,
        }),
      });
      const availability = await readAuthResponse(availabilityResponse, "account availability check");
      if (!availabilityResponse.ok || !availability.success) {
        throw new Error(availability.message ?? "Some account details are already in use.");
      }

      const token = await account.createEmailToken({ userId: ID.unique(), email: fields.email });
      setPendingVerification({ userId: token.userId, tokenId: token.$id, fields });
    } catch (error: unknown) {
      setSubmissionMessage(
        error instanceof Error
          ? error.message
          : "Unable to create your account. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function renderError(field: ProfileField): JSX.Element | null {
    const error = errors[field];
    return error ? (
      <p id={`${field}-error`} className="mt-1.5 text-xs leading-5 text-[#b74e3d]">
        {error}
      </p>
    ) : null;
  }

  if (pendingVerification) {
    return <Verify {...pendingVerification} route="create" onCancel={() => setPendingVerification(null)} />;
  }

  return (
    <form noValidate onSubmit={submitForm} className="space-y-5">
      {hasAttemptedSubmit && Object.keys(errors).length > 0 ? (
        <p
          role="alert"
          className="rounded-xl border border-[#f1c7bd] bg-[#fff3f0] px-4 py-3 text-sm text-[#a74434]"
        >
          Please correct the highlighted fields before continuing.
        </p>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="username"
            className="text-xs font-semibold text-[#514a40]"
          >
            Username <span className="text-[#df6044]">*</span>
          </label>
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            value={values.username}
            onChange={(event) => handleTextChange(event, "username")}
            minLength={3}
            maxLength={20}
            required
            aria-invalid={Boolean(errors.username)}
            aria-describedby={errors.username ? "username-error" : "username-hint"}
            placeholder="Enter your username"
            className={fieldClassName}
          />
          <p id="username-hint" className="mt-1.5 text-[11px] text-[#938b7f]">
            3–20 characters; letters, numbers, dots, or underscores.
          </p>
          {renderError("username")}
        </div>

        <div>
          <label htmlFor="email" className="text-xs font-semibold text-[#514a40]">
            Email address <span className="text-[#df6044]">*</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={values.email}
            onChange={(event) => handleTextChange(event, "email")}
            maxLength={254}
            required
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
            placeholder="you@example.com"
            className={fieldClassName}
          />
          {renderError("email")}
        </div>

        <div>
          <label
            htmlFor="phonenumber"
            className="text-xs font-semibold text-[#514a40]"
          >
            Phone number <span className="text-[#df6044]">*</span>
          </label>
          <div className="mt-2 flex h-12 items-center rounded-xl border border-[#e9e4dc] bg-[#fffdf9] transition focus-within:border-[#df6044]/60 focus-within:bg-white focus-within:ring-4 focus-within:ring-[#df6044]/10">
            <span className="border-r border-[#e9e4dc] px-3.5 text-sm text-[#81786d]">
              +91
            </span>
            <input
              id="phonenumber"
              name="phonenumber"
              type="tel"
              autoComplete="tel-national"
              inputMode="numeric"
              value={values.phonenumber}
              onChange={(event) => handleTextChange(event, "phonenumber")}
              maxLength={10}
              required
              aria-invalid={Boolean(errors.phonenumber)}
              aria-describedby={
                errors.phonenumber ? "phonenumber-error" : undefined
              }
              placeholder="10-digit mobile number"
              className="h-full min-w-0 flex-1 rounded-r-xl bg-transparent px-3.5 text-sm text-[#29251f] outline-none placeholder:text-[#aaa196]"
            />
          </div>
          {renderError("phonenumber")}
        </div>

        <div>
          <label
            htmlFor="pincode"
            className="text-xs font-semibold text-[#514a40]"
          >
            PIN code <span className="text-[#df6044]">*</span>
          </label>
          <input
            id="pincode"
            name="pincode"
            type="text"
            autoComplete="postal-code"
            inputMode="numeric"
            value={values.pincode}
            onChange={(event) => handleTextChange(event, "pincode")}
            maxLength={6}
            required
            aria-invalid={Boolean(errors.pincode)}
            aria-describedby={errors.pincode ? "pincode-error" : undefined}
            placeholder="6-digit PIN code"
            className={fieldClassName}
          />
          {renderError("pincode")}
        </div>

        <div className="sm:col-span-2">
          <label className="mb-2 block text-xs font-semibold text-[#514a40]">
            Choose your delivery location <span className="text-[#df6044]">*</span>
          </label>
          <GoogleMap onLocationSelect={updateLocation} />
          <div
            id="address"
            role="status"
            aria-live="polite"
            aria-invalid={Boolean(errors.address)}
            aria-describedby={errors.address ? "address-error" : undefined}
            className={`mt-3 min-h-12 rounded-xl border px-4 py-3 text-sm leading-6 ${values.address ? "border-[#d8e3d4] bg-[#f5f8f2] text-[#354d39]" : "border-dashed border-[#e3ddd3] bg-[#faf8f3] text-[#938b7f]"}`}
          >
            {values.address || "Your selected address will appear here."}
          </div>
          {renderError("address")}
        </div>

        <div>
          <label htmlFor="state" className="text-xs font-semibold text-[#514a40]">
            State / union territory <span className="text-[#df6044]">*</span>
          </label>
          <select
            id="state"
            name="state"
            autoComplete="address-level1"
            value={values.state}
            disabled
            required
            aria-invalid={Boolean(errors.state)}
            aria-describedby={errors.state ? "state-error" : undefined}
            className={fieldClassName}
          >
            <option value="">Choose a map location</option>
            {values.state && !indianStates.some((state) => state.name === values.state) ? <option value={values.state}>{values.state}</option> : null}
            {indianStates.map((state) => (
              <option key={state.code} value={state.name}>
                {state.name}
                {state.type === "UT" ? " (UT)" : ""}
              </option>
            ))}
          </select>
          {renderError("state")}
        </div>

        <div>
          <label
            htmlFor="district"
            className="text-xs font-semibold text-[#514a40]"
          >
            District <span className="text-[#df6044]">*</span>
          </label>
          <select
            id="district"
            name="district"
            autoComplete="address-level2"
            value={values.district}
            disabled
            required
            aria-invalid={Boolean(errors.district)}
            aria-describedby={
              errors.district ? "district-error" : "district-hint"
            }
            className={fieldClassName}
          >
            <option value="">
              "Choose a map location"
            </option>
            {values.district && !districts.some((district) => district.name === values.district) ? <option value={values.district}>{values.district}</option> : null}
            {districts.map((district) => (
              <option key={district.code} value={district.name}>
                {district.name}
              </option>
            ))}
          </select>
          {!errors.district ? (
            <p id="district-hint" className="mt-1.5 text-[11px] text-[#938b7f]">
              State and district are filled from your selected map location.
            </p>
          ) : null}
          {renderError("district")}
        </div>

        <div>
          <label htmlFor="password" className="text-xs font-semibold text-[#514a40]">
            Password <span className="text-[#df6044">*</span>
          </label>
          <div className="relative">
            <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" value={values.password} onChange={(event) => updateField("password", event.target.value)} minLength={8} maxLength={128} required aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? "password-error" : "password-hint"} className={`${fieldClassName} pr-12`} />
            <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-[#81786d] hover:text-[#df6044] focus-visible:outline-2 focus-visible:outline-[#df6044]">
              <EyeIcon visible={showPassword} />
            </button>
          </div>
          <p id="password-hint" className="mt-1.5 text-[11px] text-[#938b7f]">Use 8–128 characters.</p>
          {renderError("password")}
        </div>

        <div>
          <label htmlFor="confirmPassword" className="text-xs font-semibold text-[#514a40]">
            Confirm password <span className="text-[#df6044">*</span>
          </label>
          <div className="relative">
            <input id="confirmPassword" name="confirmPassword" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" value={values.confirmPassword} onChange={(event) => updateField("confirmPassword", event.target.value)} maxLength={128} required aria-invalid={Boolean(errors.confirmPassword)} aria-describedby={errors.confirmPassword ? "confirmPassword-error" : undefined} className={`${fieldClassName} pr-12`} />
            <button type="button" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-[#81786d] hover:text-[#df6044] focus-visible:outline-2 focus-visible:outline-[#df6044]">
              <EyeIcon visible={showConfirmPassword} />
            </button>
          </div>
          {renderError("confirmPassword")}
        </div>
      </div>

      {submissionMessage ? (
        <p
          role={submitted ? "status" : "alert"}
          className={
            submitted
              ? "rounded-xl border border-[#d6e4cc] bg-[#f1f7ed] px-4 py-3 text-sm leading-6 text-[#45663d]"
              : "rounded-xl border border-[#f1c7bd] bg-[#fff3f0] px-4 py-3 text-sm leading-6 text-[#a74434]"
          }
        >
          {submissionMessage}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#df6044] px-6 text-sm font-semibold text-white shadow-[0_8px_20px_-10px_rgba(223,96,68,0.8)] transition hover:-translate-y-0.5 hover:bg-[#ca5038] hover:shadow-[0_12px_24px_-12px_rgba(223,96,68,0.9)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#29251f] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isSubmitting ? "Creating account..." : "Create my account"}
        <span aria-hidden="true">→</span>
      </button>

      <p className="text-center text-[11px] leading-5 text-[#938b7f]">
        We&apos;ll use these details to set up your MenuMojo account.
      </p>
    </form>
  );
}
