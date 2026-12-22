import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useForm } from "react-hook-form";
import { loginSchema, type LoginFormData } from "@/features/auth/validations/login.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLogin } from "@/features/auth/hooks/useLogin";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getDashboardRoute } from "@/utils/getDashboardRoute";
import ButtonLoader from "../common/ButtonLoader";
import AuthNotice from "../auth/AuthNotice";
import PasswordInput from "../auth/PasswordInput";
import { sessionNotices } from "../auth/sessionNotices";
import { useAuthStore } from "@/store/auth.store";

/** Set by ProtectedRoute (the page to return to) and by the reset page (email, success). */
interface LoginLocationState {
    from?: string;
    email?: string;
    passwordReset?: boolean;
}

/* Only same-app paths, never the error pages, are returned to after signing in. */
const safeReturnPath = (from: string | undefined) =>
    from && from.startsWith("/") && !from.startsWith("//") &&
    !["/login", "/unauthorized", "/not-found"].some((p) => from.startsWith(p))
        ? from
        : null;

const LoginForm = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const state = (location.state ?? {}) as LoginLocationState;

    // Read the "why you're here" message once, then clear it so it doesn't come back.
    const [notice] = useState(() => useAuthStore.getState().notice);
    const clearNotice = useAuthStore((s) => s.clearNotice);
    useEffect(() => {
        if (notice) clearNotice();
    }, [notice, clearNotice]);

    const { register, handleSubmit, formState: { errors } } = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: state.email ?? "",
            password: "",
            remember: false,
        },
    });

    const { mutate, isPending } = useLogin();

    const onSubmit = (data: LoginFormData) => {
        mutate(data, {
            onSuccess: (response) => {
                navigate(safeReturnPath(state.from) ?? getDashboardRoute(response.data.user.role), {
                    replace: true,
                });
            },
        });
    };

    const message = state.passwordReset
        ? {
              tone: "success" as const,
              title: "Password updated",
              body: "Sign in with your new password. Every other device has been signed out.",
          }
        : notice
          ? sessionNotices[notice]
          : null;

    return (
        <div className="auth-enter w-full">

            <div>
                <h2 className="text-2xl leading-tight font-semibold tracking-tight text-slate-900">Sign in</h2>
                <p className="mt-1 text-sm text-slate-500">Welcome back. Sign in to continue to VAAD HCM.</p>
            </div>

            {message && (
                <AuthNotice tone={message.tone} title={message.title} className="mt-5">
                    {message.body}
                </AuthNotice>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
                <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-slate-700">Work email</Label>
                    <div className="relative">
                        <Mail aria-hidden="true" className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                            {...register("email")}
                            id="email"
                            type="email"
                            autoComplete="username"
                            autoFocus={!state.email}
                            placeholder="you@company.com"
                            aria-invalid={Boolean(errors.email)}
                            className="h-10 rounded-lg border-slate-200 bg-white pl-10 shadow-xs"
                        />
                    </div>
                    {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                </div>

                <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                        <Label htmlFor="password" className="text-slate-700">Password</Label>
                        <Link to="/forgot-password" className="text-sm font-medium text-primary hover:underline">
                            Forgot password?
                        </Link>
                    </div>
                    <PasswordInput
                        {...register("password")}
                        id="password"
                        autoComplete="current-password"
                        autoFocus={Boolean(state.email)}
                        placeholder="Enter your password"
                        aria-invalid={Boolean(errors.password)}
                        className="h-10 rounded-lg border-slate-200 bg-white shadow-xs"
                    />
                    {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
                </div>

                {/* A 30-day session instead of 12 hours */}
                <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm text-slate-600">
                    <input type="checkbox" {...register("remember")} className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-primary" />
                    Keep me signed in for 30 days
                </label>

                <Button type="submit" disabled={isPending} className="h-10 w-full rounded-lg text-[15px] font-medium text-white shadow-sm">
                    {isPending ? <ButtonLoader text="Signing in..." /> : "Sign in"}
                </Button>
            </form>

            <p className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
                New here? HR creates your account and sends your sign-in details.
            </p>
        </div>
    );
};

export default LoginForm;
