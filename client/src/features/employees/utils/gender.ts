/** Stored gender values (the server accepts only these). Leave types can be limited to female or male. */
export type Gender = "female" | "male" | "prefer_not_to_say";

export const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

export const genderLabel = (value: string | null | undefined) =>
  GENDER_OPTIONS.find((option) => option.value === value?.toLowerCase())?.label ?? null;

/** Maps older free-text values ("Male", "F") to a stored value, or "" when unknown. */
export const toGenderValue = (value: string | null | undefined): Gender | "" => {
  const text = (value ?? "").trim().toLowerCase();
  if (text === "female" || text === "f") return "female";
  if (text === "male" || text === "m") return "male";
  if (text === "prefer_not_to_say" || text === "prefer not to say") return "prefer_not_to_say";
  return "";
};
