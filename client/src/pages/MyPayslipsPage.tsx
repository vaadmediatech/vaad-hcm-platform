import MyPayslips from "@/features/payroll/components/my/MyPayslips";

const MyPayslipsPage = () => (
  <div className="space-y-6">
    <header>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">My payslips</h1>
      <p className="mt-1 text-sm text-slate-500">Your pay for each month, with a PDF payslip to download.</p>
    </header>
    <MyPayslips />
  </div>
);

export default MyPayslipsPage;
