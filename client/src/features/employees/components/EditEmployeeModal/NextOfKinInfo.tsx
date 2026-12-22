import { Field, FieldGroup } from "./FormParts";
import { a11y, inputClass, textareaClass, type SectionProps } from "./formStyles";

const RELATIONSHIPS = ["Spouse", "Parent", "Child", "Sibling", "Relative", "Friend", "Guardian"];

const NextOfKinInfo = ({ form, errors, changed, handleChange }: SectionProps) => {
  const field = { errors, changed };

  return (
    <FieldGroup title="Next of kin" description="Their legal next of kin, which may differ from the emergency contact.">
      <Field name="next_of_kin_name" label="Full name" {...field}>
        <input id="next_of_kin_name" name="next_of_kin_name" value={form.next_of_kin_name ?? ""}
          onChange={handleChange} className={inputClass} {...a11y("next_of_kin_name", errors)} />
      </Field>
      <Field name="next_of_kin_relationship" label="Relationship" {...field}>
        <input id="next_of_kin_relationship" name="next_of_kin_relationship" list="relationship-options"
          value={form.next_of_kin_relationship ?? ""} onChange={handleChange} placeholder="e.g. Spouse"
          className={inputClass} {...a11y("next_of_kin_relationship", errors)} />
      </Field>
      <Field name="next_of_kin_phone" label="Phone" {...field}>
        <input id="next_of_kin_phone" name="next_of_kin_phone" type="tel" value={form.next_of_kin_phone ?? ""}
          onChange={handleChange} className={inputClass} {...a11y("next_of_kin_phone", errors)} />
      </Field>
      <Field name="next_of_kin_email" label="Email" {...field}>
        <input id="next_of_kin_email" name="next_of_kin_email" type="email" value={form.next_of_kin_email ?? ""}
          onChange={handleChange} placeholder="Optional" className={inputClass} {...a11y("next_of_kin_email", errors)} />
      </Field>
      <Field name="next_of_kin_address" label="Address" className="sm:col-span-2" {...field}>
        <textarea id="next_of_kin_address" name="next_of_kin_address" rows={2} value={form.next_of_kin_address ?? ""}
          onChange={handleChange} className={textareaClass} {...a11y("next_of_kin_address", errors)} />
      </Field>
      <datalist id="relationship-options">
        {RELATIONSHIPS.map((relationship) => (
          <option key={relationship} value={relationship} />
        ))}
      </datalist>
    </FieldGroup>
  );
};

export default NextOfKinInfo;
