import { Lock } from "lucide-react";
import { Field, FieldGroup } from "./FormParts";
import { a11y, inputClass, type SectionProps } from "./formStyles";

const PayrollAndBank = ({ form, errors, changed, handleChange }: SectionProps) => {
  const field = { errors, changed };

  return (
    <div className="space-y-4">
      <FieldGroup title="Tax">
        <Field name="paye_id" label="PAYE ID" hint="Tax identification number used on payslips." className="sm:col-span-2" {...field}>
          <input id="paye_id" name="paye_id" value={form.paye_id ?? ""} onChange={handleChange}
            className={`${inputClass} font-mono`} {...a11y("paye_id", errors)} />
        </Field>
      </FieldGroup>

      <FieldGroup title="Salary account" description="Where salary is paid each month.">
        <Field name="bank_name" label="Bank" {...field}>
          <input id="bank_name" name="bank_name" value={form.bank_name ?? ""} onChange={handleChange}
            placeholder="e.g. GTBank" className={inputClass} {...a11y("bank_name", errors)} />
        </Field>
        <Field name="account_number" label="Account number" {...field}>
          <input id="account_number" name="account_number" inputMode="numeric" autoComplete="off"
            value={form.account_number ?? ""} onChange={handleChange} maxLength={20}
            className={`${inputClass} font-mono tracking-wider`} {...a11y("account_number", errors)} />
        </Field>
        <Field name="account_name" label="Account name" hint="Must match the name the bank holds." className="sm:col-span-2" {...field}>
          <input id="account_name" name="account_name" value={form.account_name ?? ""} onChange={handleChange}
            className={inputClass} {...a11y("account_name", errors)} />
        </Field>
      </FieldGroup>

      <p className="flex items-center gap-2 px-1 text-xs text-slate-500">
        <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        The account number is masked on the profile until someone reveals it.
      </p>
    </div>
  );
};

export default PayrollAndBank;
