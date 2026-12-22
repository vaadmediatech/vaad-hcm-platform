import { useGetCities } from "@/features/location/hooks/useGetCities";
import { useGetCountries } from "@/features/location/hooks/useGetCountries";
import { useGetStates } from "@/features/location/hooks/useGetStates";
import type { ChangeEvent } from "react";
import { Field, FieldGroup } from "./FormParts";
import { a11y, inputClass, selectClass, type SectionProps } from "./formStyles";

interface PersonalInfoProps extends SectionProps {
  /** Self-service: identity fields are read-only (HR manages them). */
  readOnlyIdentity?: boolean;
}

const PersonalInfo = ({ form, errors, changed, handleChange, readOnlyIdentity = false }: PersonalInfoProps) => {
  const { data: countries } = useGetCountries();
  const countryCode = countries?.data.find((country) => country.name === form.nationality)?.code ?? "";

  const { data: states } = useGetStates(countryCode);
  const stateCode = states?.data.find((state) => state.name === form.state_of_residence)?.code ?? "";

  const { data: cities } = useGetCities(countryCode, stateCode);

  const clear = (name: string) =>
    handleChange({ target: { name, value: "" } } as ChangeEvent<HTMLSelectElement>);

  const handleCountryChange = (e: ChangeEvent<HTMLSelectElement>) => {
    handleChange(e);
    clear("state_of_residence");
    clear("city");
  };

  const handleStateChange = (e: ChangeEvent<HTMLSelectElement>) => {
    handleChange(e);
    clear("city");
  };

  const field = { errors, changed };
  const hrOnly = readOnlyIdentity ? "Managed by HR" : undefined;

  return (
    <div className="space-y-4">
      <FieldGroup title="Identity" description={readOnlyIdentity ? "Ask HR if any of this is wrong." : undefined}>
        <Field name="first_name" label="First name" required={!readOnlyIdentity} {...field}>
          <input id="first_name" name="first_name" value={form.first_name ?? ""} onChange={handleChange}
            disabled={readOnlyIdentity} autoComplete="given-name" className={inputClass} {...a11y("first_name", errors)} />
        </Field>
        <Field name="last_name" label="Last name" required={!readOnlyIdentity} {...field}>
          <input id="last_name" name="last_name" value={form.last_name ?? ""} onChange={handleChange}
            disabled={readOnlyIdentity} autoComplete="family-name" className={inputClass} {...a11y("last_name", errors)} />
        </Field>
        <Field name="middle_name" label="Middle name" {...field}>
          <input id="middle_name" name="middle_name" value={form.middle_name ?? ""} onChange={handleChange}
            disabled={readOnlyIdentity} autoComplete="additional-name" className={inputClass} {...a11y("middle_name", errors)} />
        </Field>
        <Field name="gender" label="Gender" {...field}>
          <select id="gender" name="gender" value={form.gender ?? ""} onChange={handleChange}
            disabled={readOnlyIdentity} className={selectClass} {...a11y("gender", errors)}>
            <option value="">Not specified</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            {form.gender && !["Male", "Female"].includes(form.gender) && (
              <option value={form.gender}>{form.gender}</option>
            )}
          </select>
        </Field>
        <Field name="date_of_birth" label="Date of birth" hint={hrOnly} {...field}>
          <input id="date_of_birth" name="date_of_birth" type="date" value={form.date_of_birth?.slice(0, 10) ?? ""}
            onChange={handleChange} disabled={readOnlyIdentity} max={new Date().toISOString().slice(0, 10)}
            className={inputClass} {...a11y("date_of_birth", errors)} />
        </Field>
        <Field name="nationality" label="Nationality" hint={hrOnly} {...field}>
          <select id="nationality" name="nationality" value={form.nationality ?? ""} onChange={handleCountryChange}
            disabled={readOnlyIdentity} className={selectClass} {...a11y("nationality", errors)}>
            <option value="">Select country</option>
            {form.nationality && !countries?.data.some((country) => country.name === form.nationality) && (
              <option value={form.nationality}>{form.nationality}</option>
            )}
            {countries?.data.map((country) => (
              <option key={country.id} value={country.name}>{country.name}</option>
            ))}
          </select>
        </Field>
      </FieldGroup>

      <FieldGroup title="Contact">
        <Field name="email" label="Personal email" required={!readOnlyIdentity} hint={hrOnly ?? "Used to sign in."}
          className="sm:col-span-2" {...field}>
          <input id="email" name="email" type="email" value={form.email ?? ""} onChange={handleChange}
            disabled={readOnlyIdentity} autoComplete="email" className={inputClass} {...a11y("email", errors)} />
        </Field>
        <Field name="phone" label="Phone" {...field}>
          <input id="phone" name="phone" type="tel" value={form.phone ?? ""} onChange={handleChange}
            autoComplete="tel" placeholder="+234 800 000 0000" className={inputClass} {...a11y("phone", errors)} />
        </Field>
        <Field name="alternate_phone" label="Alternate phone" {...field}>
          <input id="alternate_phone" name="alternate_phone" type="tel" value={form.alternate_phone ?? ""}
            onChange={handleChange} placeholder="Optional" className={inputClass} {...a11y("alternate_phone", errors)} />
        </Field>
      </FieldGroup>

      <FieldGroup title="Home address">
        <Field name="state_of_residence" label="State" {...field}>
          <select id="state_of_residence" name="state_of_residence" value={form.state_of_residence ?? ""}
            onChange={handleStateChange} disabled={!countryCode && !form.state_of_residence} className={selectClass}
            {...a11y("state_of_residence", errors)}>
            <option value="">{countryCode ? "Select state" : "Choose a nationality first"}</option>
            {form.state_of_residence && !states?.data.some((state) => state.name === form.state_of_residence) && (
              <option value={form.state_of_residence}>{form.state_of_residence}</option>
            )}
            {states?.data.map((state) => (
              <option key={state.id} value={state.name}>{state.name}</option>
            ))}
          </select>
        </Field>
        <Field name="city" label="City" {...field}>
          <select id="city" name="city" value={form.city ?? ""} onChange={handleChange}
            disabled={!stateCode && !form.city} className={selectClass} {...a11y("city", errors)}>
            <option value="">{stateCode ? "Select city" : "Choose a state first"}</option>
            {form.city && !cities?.data.some((city) => city.name === form.city) && (
              <option value={form.city}>{form.city}</option>
            )}
            {cities?.data.map((city) => (
              <option key={city.id} value={city.name}>{city.name}</option>
            ))}
          </select>
        </Field>
        <Field name="residential_address" label="Street address" className="sm:col-span-2" {...field}>
          <input id="residential_address" name="residential_address" value={form.residential_address ?? ""}
            onChange={handleChange} autoComplete="street-address" placeholder="House number, street, area"
            className={inputClass} {...a11y("residential_address", errors)} />
        </Field>
      </FieldGroup>
    </div>
  );
};

export default PersonalInfo;
