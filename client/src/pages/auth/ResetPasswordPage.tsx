import AuthLayout from "@/components/auth/AuthLayout";
import AuthNotice from "@/components/auth/AuthNotice";
import PasswordChecklist from "@/components/auth/PasswordChecklist";
import PasswordInput from "@/components/auth/PasswordInput";
import ButtonLoader from "@/components/common/ButtonLoader";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useResetLink, useResetPassword } from "@/features/auth/hooks/usePasswordReset";
import { readAuthError } from "@/features/auth/utils/authErrors";
import {
  resetPasswordSchema,
  type ResetPasswordFormData,
} from "@/features/auth/validations/password.schema";
import { useAuthStore } from "@/store/auth.store";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, KeyRound, LinkIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

/* The token leaves the address bar (history, screenshots, shoulder-surfing) but
   survives a refresh of this tab. */
const TOKEN_KEY = "vaad-reset-token";

const ResetPasswordPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [token] = useState<string | null>(
    () => searchParams.get("token") || sessionStorage.getItem(TOKEN_KEY)
  );
  const [linkProblem, setLinkProblem] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const link = useResetLink(token);
  const { mutate, isPending } = useResetPassword();

  useEffect(() => {
    if (!searchParams.has("token")) return;
    const fromUrl = searchParams.get("token");
    if (fromUrl) sessionStorage.setItem(TOKEN_KEY, fromUrl);
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirm_password: "" },
  });
  const password = useWatch({ control, name: "password" });

  const onSubmit = (data: ResetPasswordFormData) => {
    if (!token) return;
    setSubmitError(null);

    mutate(
      { token, ...data },
      {
        onSuccess: (result) => {
          sessionStorage.removeItem(TOKEN_KEY);
          // Every session was ended on the server, this browser's included.
          useAuthStore.getState().logout();
          queryClient.clear();
          navigate("/login", { replace: true, state: { passwordReset: true, email: result.data.email } });
        },
        onError: (err) => {
          const { code, message } = readAuthError(err, "We couldn't reset your password. Please try again.");
          if (code === "RESET_TOKEN_INVALID" || code === "RESET_TOKEN_EXPIRED" || code === "AUTH_ACCOUNT_DISABLED") {
            sessionStorage.removeItem(TOKEN_KEY);
            setLinkProblem(message);
          } else {
            setSubmitError(message);
          }
        },
      }
    );
  };

  const invalidMessage = !token
    ? "This page needs the link from your password reset email."
    : (linkProblem ??
      (link.isError
        ? readAuthError(link.error, "This reset link is no longer valid. Request a new one.").message
        : null));

  return (
    <AuthLayout>
      <div className="auth-enter">

        {invalidMessage ? (
          <div className="mt-8 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <LinkIcon aria-hidden="true" className="h-7 w-7" />
            </span>
            <h1 className="mt-5 text-2xl font-bold text-foreground">This link can't be used</h1>
            <p className="mt-2 text-sm text-muted-foreground" role="alert">
              {invalidMessage}
            </p>
            <Button asChild className="mt-6 h-10 w-full rounded-lg text-white">
              <Link to="/forgot-password">Request a new link</Link>
            </Button>
          </div>
        ) : link.isPending ? (
          <div className="mt-8 space-y-4" aria-busy="true" aria-label="Checking your reset link">
            <Skeleton className="mx-auto h-7 w-56" />
            <Skeleton className="mx-auto h-4 w-72" />
            <Skeleton className="mt-6 h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <>
            <div className="mt-6 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <KeyRound aria-hidden="true" className="h-6 w-6" />
              </span>
              <h1 className="mt-4 text-2xl font-bold text-foreground">Choose a new password</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Hi {link.data?.firstName}, set a new password for{" "}
                <span className="font-medium text-foreground">{link.data?.email}</span>.
              </p>
            </div>

            {submitError && (
              <AuthNotice tone="warning" title="Password not changed" className="mt-5">
                {submitError}
              </AuthNotice>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5" noValidate>
              {/* Lets password managers save the new password against the right account. */}
              <input type="text" name="username" autoComplete="username" value={link.data?.email ?? ""} readOnly hidden />

              <div className="space-y-2">
                <Label htmlFor="password">New password</Label>
                <PasswordInput
                  {...register("password")}
                  id="password"
                  autoComplete="new-password"
                  autoFocus
                  placeholder="Enter a new password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby="password-rules"
                />
                <PasswordChecklist id="password-rules" value={password} />
                {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm_password">Confirm new password</Label>
                <PasswordInput
                  {...register("confirm_password")}
                  id="confirm_password"
                  autoComplete="new-password"
                  placeholder="Enter it again"
                  aria-invalid={Boolean(errors.confirm_password)}
                />
                {errors.confirm_password && (
                  <p className="text-sm text-destructive">{errors.confirm_password.message}</p>
                )}
              </div>

              <p className="text-xs text-muted-foreground">
                For your security, every device signed in to your account will be signed out.
              </p>

              <Button type="submit" disabled={isPending} className="h-10 w-full rounded-lg text-white">
                {isPending ? <ButtonLoader text="Saving..." /> : "Reset password"}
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

export default ResetPasswordPage;
