"use client";

import { useRef, useState } from "react";
import {
  APIProvider,
  AdvancedMarker,
  Map,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import { getIndianDistricts, indianStates } from "../data/india-locations";

type GoogleMapProps = {
  onLocationSelect: (location: { address: string; state: string; district: string }) => void;
};

function normalizeLocationName(value: string): string {
  return value.toLocaleLowerCase().replace(/\bdistrict\b/g, "").replace(/[^a-z0-9]/g, "");
}

function getAddressComponent(
  components: google.maps.places.AddressComponent[] | undefined,
  type: string,
): google.maps.places.AddressComponent | undefined {
  return components?.find((component) => component.types.includes(type));
}

function MapContent({ onLocationSelect }: GoogleMapProps) {
  const map = useMap();
  const places = useMapsLibrary("places");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [marker, setMarker] = useState<google.maps.LatLngLiteral | null>(null);
  const sessionToken = useRef<google.maps.places.AutocompleteSessionToken | null>(null);

  async function searchLocation(): Promise<void> {
    if (!places || !query.trim()) return;

    setError("");
    try {
      sessionToken.current ??= new places.AutocompleteSessionToken();
      const { suggestions: results } = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: query.trim(),
        sessionToken: sessionToken.current,
      });
      setSuggestions(results);
      if (results.length === 0) setError("No matching places found. Try another search.");
    } catch (searchError) {
      console.error("Location search failed:", searchError);
      setError("Location search is unavailable right now. Please try again.");
    }
  }

  async function selectLocation(suggestion: google.maps.places.AutocompleteSuggestion): Promise<void> {
    if (!map || !places || !suggestion.placePrediction) return;

    try {
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({ fields: ["displayName", "formattedAddress", "location", "viewport", "addressComponents"] });
      if (!place.location) return;

      const position = { lat: place.location.lat(), lng: place.location.lng() };
      if (place.viewport) map.fitBounds(place.viewport);
      else {
        map.panTo(position);
        map.setZoom(16);
      }

      const address = place.formattedAddress?.trim() || place.displayName?.trim() || query.trim();
      const components = place.addressComponents;
      const stateComponent = getAddressComponent(components, "administrative_area_level_1");
      const stateValue = stateComponent?.longText?.trim() || "";
      const selectedState = stateValue
        ? indianStates.find((item) =>
            normalizeLocationName(item.name) === normalizeLocationName(stateValue)
            || item.code.toLocaleLowerCase() === stateComponent?.shortText?.toLocaleLowerCase(),
          )
        : undefined;
      const state = selectedState?.name || stateValue;
      const districtComponent = ["administrative_area_level_2", "administrative_area_level_3", "locality"]
        .map((type) => getAddressComponent(components, type))
        .find((component) => component?.longText?.trim());
      const districtValue = districtComponent?.longText?.trim() || "";
      const district = selectedState
        ? getIndianDistricts(selectedState).find((item) =>
            normalizeLocationName(item.name) === normalizeLocationName(districtValue),
          )?.name || districtValue
        : districtValue;
      setMarker(position);
      setQuery(place.displayName?.toString() || address);
      setSuggestions([]);
      setError("");
      onLocationSelect({ address, state, district });
      sessionToken.current = new places.AutocompleteSessionToken();
    } catch (selectionError) {
      console.error("Could not select location:", selectionError);
      setError("Could not select that place. Please try again.");
    }
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <div className="flex gap-2 rounded-2xl border border-[#e9e4dc] bg-white p-1.5 shadow-sm transition focus-within:border-[#df6044]/50 focus-within:ring-4 focus-within:ring-[#df6044]/10">
          <label className="sr-only" htmlFor="location-search">Search for your delivery location</label>
          <input
            id="location-search"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSuggestions([]);
              setError("");
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void searchLocation();
              }
            }}
            placeholder="Search an area, street, or landmark"
            className="h-11 min-w-0 flex-1 bg-transparent px-3 text-sm text-[#29251f] outline-none placeholder:text-[#aaa196]"
          />
          <button
            type="button"
            onClick={() => void searchLocation()}
            disabled={!query.trim()}
            className="shrink-0 rounded-xl bg-[#29251f] px-4 text-xs font-semibold text-white transition hover:bg-[#df6044] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Search
          </button>
        </div>
        {suggestions.length > 0 ? (
          <ul className="absolute inset-x-0 top-full z-20 mt-2 max-h-56 overflow-y-auto rounded-2xl border border-[#eee9e1] bg-white p-1.5 shadow-xl" aria-label="Location suggestions">
            {suggestions.map((suggestion, index) => {
              const prediction = suggestion.placePrediction;
              if (!prediction) return null;
              return (
                <li key={`${prediction.placeId}-${index}`}>
                  <button
                    type="button"
                    onClick={() => void selectLocation(suggestion)}
                    className="flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left text-sm text-[#514a40] transition hover:bg-[#faf4ee] focus-visible:outline-2 focus-visible:outline-[#df6044]"
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="mt-0.5 size-4 shrink-0 text-[#d96849]" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7"><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.2" /></svg>
                    <span>{prediction.text.toString()}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
        {error ? <p role="status" className="mt-2 text-xs text-[#b74e3d]">{error}</p> : null}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#e9e4dc] bg-[#f2efe8]">
        <Map
          defaultCenter={{ lat: 10.8505, lng: 76.2711 }}
          defaultZoom={7}
          mapId={process.env.NEXT_PUBLIC_GOOGLE_MAP_ID}
          gestureHandling="cooperative"
          style={{ width: "100%", height: "300px" }}
        >
          {marker ? <AdvancedMarker position={marker} /> : null}
        </Map>
      </div>
      <p className="text-[11px] leading-5 text-[#938b7f]">Search and choose a result to set your delivery address.</p>
    </div>
  );
}

export default function GoogleMap({ onLocationSelect }: GoogleMapProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return (
      <div role="status" className="rounded-xl border border-[#f0d5ce] bg-[#fff6f3] px-4 py-3 text-xs leading-5 text-[#a74434]">
        Google Maps isn&apos;t configured. Add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to the frontend environment to choose an address.
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey}>
      <MapContent onLocationSelect={onLocationSelect} />
    </APIProvider>
  );
}
