import { Field, FieldGroup } from "./FormParts";
import { a11y, inputClass, type SectionProps } from "./formStyles";

const EmergencyInfo = ({ form, errors, changed, handleChange }: SectionProps) => {
  const field = { errors, changed };

  return (
    <FieldGroup title="Emergency contact" description="The person we call first if something happens at work.">
      <Field name="emergency_contact_name" label="Full name" {...field}>
        <input id="emergency_contact_name" name="emergency_contact_name" value={form.emergency_contact_name ?? ""}
          onChange={handleChange} className={inputClass} {...a11y("emergency_contact_name", errors)} />
      </Field>
      <Field name="emergency_contact_relationship" label="Relationship" {...field}>
        <input id="emergency_contact_relationship" name="emergency_contact_relationship" list="relationship-options"
          value={form.emergency_contact_relationship ?? ""} onChange={handleChange} placeholder="e.g. Sibling"
          className={inputClass} {...a11y("emergency_contact_relationship", errors)} />
      </Field>
      <Field name="emergency_contact_number" label="Phone" className="sm:col-span-2" {...field}>
        <input id="emergency_contact_number" name="emergency_contact_number" type="tel"
          value={form.emergency_contact_number ?? ""} onChange={handleChange} placeholder="+234 800 000 0000"
          className={inputClass} {...a11y("emergency_contact_number", errors)} />
      </Field>
    </FieldGroup>
  );
};

export default EmergencyInfo;
