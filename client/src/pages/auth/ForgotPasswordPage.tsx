import AuthLayout from "@/components/auth/AuthLayout";
import AuthNotice from "@/components/auth/AuthNotice";
import ButtonLoader from "@/components/common/ButtonLoader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRequestPasswordReset } from "@/features/auth/hooks/usePasswordReset";
import { readAuthError } from "@/features/auth/utils/authErrors";
import {
  forgotPasswordSchema,
  type ForgotPasswordFormData,
} from "@/features/auth/validations/password.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Mail, MailCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";

/** Seconds before "Send again" is offered, so a slow email isn't requested twice. */
const RESEND_AFTER_SECONDS = 60;

const ForgotPasswordPage = () => {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const { mutate, isPending } = useRequestPasswordReset();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const send = (email: string) => {
    setError(null);
    mutate(email, {
      onSuccess: () => {
        setSentTo(email);
        setCooldown(RESEND_AFTER_SECONDS);
      },
      onError: (err) => setError(readAuthError(err, "We couldn't send the email. Please try again.").message),
    });
  };

  return (
    <AuthLayout>
      <div className="auth-enter">

        {sentTo ? (
          <div className="mt-8 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <MailCheck aria-hidden="true" className="h-7 w-7" />
            </span>
            <h1 className="mt-5 text-2xl font-bold text-foreground">Check your email</h1>
            <p className="mt-2 text-sm text-muted-foreground" role="status">
              If an account exists for <span className="font-medium text-foreground">{sentTo}</span>, we've
              sent a link to reset the password. It works once and expires in 30 minutes.
            </p>

            <div className="mt-6 rounded-lg border border-border bg-slate-50 px-4 py-3 text-left text-sm text-muted-foreground">
              <p className="font-medium text-foreground">Didn't get it?</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                <li>Check your spam or junk folder.</li>
                <li>Make sure you used your work email address.</li>
                <li>Still nothing? Ask HR or your administrator for help.</li>
              </ul>
            </div>

            {error && (
              <AuthNotice tone="warning" title="Couldn't send again" className="mt-4 text-left">
                {error}
              </AuthNotice>
            )}

            <div className="mt-6 flex flex-col gap-3">
              <Button
                type="button"
                variant="outline"
                className="h-10 w-full rounded-lg"
                disabled={cooldown > 0 || isPending}
                onClick={() => send(sentTo)}
              >
                {isPending ? (
                  <ButtonLoader text="Sending..." />
                ) : cooldown > 0 ? (
                  `Send again in ${cooldown}s`
                ) : (
                  "Send again"
                )}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setSentTo(null);
                  setError(null);
                }}
                className="text-sm font-medium text-primary hover:underline"
              >
                Use a different email
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-6 text-center">
              <h1 className="text-2xl font-bold text-foreground">Forgot your password?</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Enter your work email and we'll send you a link to choose a new one.
              </p>
            </div>

            {error && (
              <AuthNotice tone="warning" title="Something went wrong" className="mt-5">
                {error}
              </AuthNotice>
            )}

            <form onSubmit={handleSubmit((data) => send(data.email))} className="mt-6 space-y-5" noValidate>
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <div className="relative">
                  <Mail aria-hidden="true" className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    {...register("email")}
                    id="email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    placeholder="you@company.com"
                    aria-invalid={Boolean(errors.email)}
                    className="h-10 rounded-lg border-slate-200 bg-white pl-10 shadow-xs"
                  />
                </div>
                {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
              </div>

              <Button type="submit" disabled={isPending} className="h-10 w-full rounded-lg text-white">
                {isPending ? <ButtonLoader text="Sending link..." /> : "Send reset link"}
              </Button>
            </form>
          </>
        )}

        <Link
          to="/login"
          className="mt-8 flex items-center justify-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Back to sign in
        </Link>
      </div>
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
