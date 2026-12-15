import {
  getDistricts,
  getStates,
  type District,
  type State,
} from "india-location-kit";

export const indianStates: State[] = getStates().sort((first, second) =>
  first.name.localeCompare(second.name),
);

const tripuraDistricts: District[] = [
  "Dhalai",
  "Gomati",
  "Khowai",
  "North Tripura",
  "Sepahijala",
  "South Tripura",
  "Unakoti",
  "West Tripura",
].map((name) => ({
  code: name.toLowerCase().replaceAll(" ", "-"),
  stateCode: "TR",
  name,
}));

export function getIndianDistricts(state: State): District[] {
  const districts = getDistricts(state.code);
  return districts.length > 0
    ? districts
    : state.name === "Tripura"
      ? tripuraDistricts
      : [];
}
