"use client";

import React, { useEffect, useState } from "react";
import { signIn, getSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  TextField,
  Label,
  Input,
  Button,
  Alert,
  AlertIndicator,
  AlertContent,
  AlertTitle,
  Spinner,
} from "@heroui/react";
import {
  Briefcase,
  Crown,
  Eye,
  EyeOff,
  Lock,
  Shield,
  User,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/redux/hook";
import { setAuthError } from "@/redux/features/auth/auth.slice";
import {
  selectAuthError,
  selectAuthLoading,
  setAuthLoading,
} from "@/redux/features/auth";
import { getDashboardHome } from "@/lib/role.helper";
import { formatLoginErrorMessage } from "@/lib/login-error";
import { PHONE_ERROR_MESSAGE, normalizePhoneNumber } from "@/lib/phone";
import PayVibeLogo from "@/components/brand/PayVibeLogo";
import InternationalPhoneField from "@/components/auth/InternationalPhoneField";

interface DemoAccount {
  role: string;
  email: string;
  password: string;
  icon: React.ReactNode;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: "Admin",
    email: "admin@payvibe.com",
    password: "admin123456",
    icon: <Crown className="h-3.5 w-3.5" />,
  },
  {
    role: "Customer",
    email: "customer@payvibe.com",
    password: "customer123456",
    icon: <User className="h-3.5 w-3.5" />,
  },
  {
    role: "Staff",
    email: "staff@payvibe.com",
    password: "123456",
    icon: <Briefcase className="h-3.5 w-3.5" />,
  },
];

function DemoAccountCard({
  account,
  onDemoLogin,
  loading,
}: {
  account: DemoAccount;
  onDemoLogin: (email: string, password: string) => void;
  loading: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => onDemoLogin(account.email, account.password)}
      disabled={loading}
      className="group w-full flex sm:flex-col items-center sm:items-start gap-2.5 sm:gap-1.5 p-2.5 rounded-xl border border-(--border) bg-(--surface-secondary)/50 hover:bg-(--surface-secondary) hover:border-[#8B83FF] hover:shadow-xs transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#8B83FF] cursor-pointer disabled:opacity-50"
      aria-label={`Sign in as ${account.role} demo account`}
    >
      <div className="flex items-center gap-2 w-full">
        <div
          className="flex items-center justify-center w-7 h-7 rounded-lg bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B83FF] transition-colors group-hover:bg-[#635BFF] group-hover:text-white shrink-0"
          aria-hidden="true"
        >
          {account.icon}
        </div>
        <span className="font-semibold text-(--text-primary) text-xs truncate">
          {account.role}
        </span>
      </div>
      <p className="text-[11px] text-(--text-muted) font-mono truncate w-full text-left hidden sm:block">
        {account.email}
      </p>
      <span className="text-[11px] text-(--text-muted) font-mono truncate sm:hidden ml-auto">
        {account.email}
      </span>
    </button>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneCountry, setPhoneCountry] = useState("bd");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const dispatch = useAppDispatch();
  const error = useAppSelector(selectAuthError);
  const loading = useAppSelector(selectAuthLoading);

  useEffect(() => {
    dispatch(setAuthError(null));
    dispatch(setAuthLoading(false));
  }, [dispatch]);

  const switchMode = (nextMode: "signin" | "signup") => {
    if (mode === nextMode) return;
    dispatch(setAuthError(null));
    setMode(nextMode);
  };

  const submitLogin = async (emailValue: string, passwordValue: string) => {
    setEmail(emailValue);
    setPassword(passwordValue);
    dispatch(setAuthError(null));
    dispatch(setAuthLoading(true));

    try {
      const res = await signIn("credentials", {
        email: emailValue,
        password: passwordValue,
        redirect: false,
      });

      if (res?.error) {
        dispatch(setAuthError(formatLoginErrorMessage(res.code)));
        return;
      }

      const session = await getSession();
      router.push(getDashboardHome(session?.user?.role));
      router.refresh();
    } catch {
      dispatch(setAuthError("Unable to sign in right now. Please try again."));
    } finally {
      dispatch(setAuthLoading(false));
    }
  };

  const submitSignUp = async () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const normalizedPhone = normalizePhoneNumber(phone, phoneCountry);

    if (!trimmedName || !trimmedEmail || password.length < 6) {
      dispatch(
        setAuthError(
          "Full name, valid email, and password (minimum 6 characters) are required.",
        ),
      );
      return;
    }

    if (!normalizedPhone) {
      dispatch(setAuthError(PHONE_ERROR_MESSAGE));
      return;
    }

    dispatch(setAuthError(null));
    dispatch(setAuthLoading(true));

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          phone: normalizedPhone,
          phoneCountry,
          email: trimmedEmail,
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        dispatch(
          setAuthError(
            data?.error || "Unable to create account. Please try again.",
          ),
        );
        return;
      }

      const signInRes = await signIn("credentials", {
        email: trimmedEmail,
        password,
        redirect: false,
      });

      if (signInRes?.error) {
        setMode("signin");
        dispatch(setAuthError("Account created. Please sign in."));
        return;
      }

      const session = await getSession();
      router.push(getDashboardHome(session?.user?.role));
      router.refresh();
    } catch {
      dispatch(
        setAuthError("Unable to create account right now. Please try again."),
      );
    } finally {
      dispatch(setAuthLoading(false));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "signup") {
      submitSignUp();
    } else {
      submitLogin(email, password);
    }
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-6 sm:py-8 bg-(--bg-app) relative overflow-hidden">
      {/* Subtle PayVibe Purple Ambient Accents */}
      <div
        className="absolute inset-0 bg-linear-to-br from-[#635BFF]/6 via-transparent to-[#8B83FF]/8 pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute top-1/4 left-1/4 w-80 h-80 rounded-full bg-[#635BFF]/10 blur-3xl pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-[#8B83FF]/10 blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      <Card className="relative overflow-visible w-full max-w-115 rounded-2xl border border-(--border) bg-(--surface) shadow-xl p-5 sm:p-7">
        <CardHeader className="flex flex-col items-center text-center gap-2 p-0 pb-4">
          <PayVibeLogo height={34} priority />
          <div className="space-y-0.5">
            <CardTitle className="text-xl sm:text-2xl font-bold tracking-tight text-(--text-primary)">
              {mode === "signin" ? "Sign in to PayVibe" : "Create your account"}
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm text-(--text-secondary)">
              {mode === "signin"
                ? "Access your digital banking & governance portal"
                : "Open your PayVibe customer account in seconds"}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="p-0 space-y-4">
          {/* Segmented Mode Switcher */}
          <div
            role="group"
            aria-label="Authentication mode"
            className="grid grid-cols-2 gap-1 rounded-xl border border-(--border) bg-(--surface-secondary) p-1"
          >
            <button
              type="button"
              aria-pressed={mode === "signin"}
              onClick={() => switchMode("signin")}
              className={`h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                mode === "signin"
                  ? "bg-[#635BFF] text-white shadow-xs"
                  : "text-(--text-secondary) hover:text-(--text-primary)"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              aria-pressed={mode === "signup"}
              onClick={() => switchMode("signup")}
              className={`h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                mode === "signup"
                  ? "bg-[#635BFF] text-white shadow-xs"
                  : "text-(--text-secondary) hover:text-(--text-primary)"
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            {error && (
              <Alert
                status="danger"
                className="w-full rounded-xl border-(--error)/30 bg-(--error)/10 py-2.5 px-3"
                role="alert"
              >
                <AlertIndicator className="text-(--error)" />
                <AlertContent>
                  <AlertTitle className="text-xs sm:text-sm font-medium text-(--error)">
                    {error}
                  </AlertTitle>
                </AlertContent>
              </Alert>
            )}

            {mode === "signup" && (
              <>
                <TextField
                  name="name"
                  type="text"
                  isRequired
                  value={name}
                  onChange={setName}
                  className="flex flex-col gap-1.5 w-full"
                >
                  <Label className="text-xs font-semibold text-(--text-secondary)">
                    Full Name
                  </Label>
                  <Input
                    id="name"
                    autoComplete="name"
                    placeholder="John Doe"
                    required
                    className="w-full h-10.5 px-3.5 rounded-xl border border-(--border) bg-(--surface) text-sm text-(--text-primary) placeholder:text-(--text-muted) focus:border-[#635BFF]! data-[focused=true]:border-[#635BFF]! focus:outline-none focus:ring-2 focus:ring-[#635BFF]/20 transition-all"
                  />
                </TextField>

                <InternationalPhoneField
                  value={phone}
                  onChange={(nextPhone, nextCountry) => {
                    setPhone(nextPhone);
                    setPhoneCountry(nextCountry);
                  }}
                  disabled={loading}
                />
              </>
            )}

            <TextField
              name="email"
              type="email"
              isRequired
              value={email}
              onChange={setEmail}
              className="flex flex-col gap-1.5 w-full"
            >
              <Label className="text-xs font-semibold text-(--text-secondary)">
                Email Address
              </Label>
              <Input
                id="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                className="w-full h-10.5 px-3.5 rounded-xl border border-(--border) bg-(--surface) text-sm text-(--text-primary) placeholder:text-(--text-muted) focus:border-[#635BFF]! data-[focused=true]:border-[#635BFF]! focus:outline-none focus:ring-2 focus:ring-[#635BFF]/20 transition-all"
              />
            </TextField>

            <TextField
              name="password"
              type={showPassword ? "text" : "password"}
              isRequired
              value={password}
              onChange={setPassword}
              className="flex flex-col gap-1.5 w-full"
            >
              <Label className="text-xs font-semibold text-(--text-secondary)">
                Password
              </Label>
              <div className="relative w-full">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    mode === "signin" ? "current-password" : "new-password"
                  }
                  placeholder={
                    mode === "signin" ? "••••••••" : "Minimum 6 characters"
                  }
                  required
                  className="w-full h-10.5 px-3.5 pr-11 rounded-xl border border-(--border) bg-(--surface) text-sm text-(--text-primary) placeholder:text-(--text-muted) focus:border-[#635BFF]! data-[focused=true]:border-[#635BFF]! focus:outline-none focus:ring-2 focus:ring-[#635BFF]/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 text-(--text-muted) hover:text-(--text-primary) focus:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/40 rounded-lg transition-colors p-1.5 cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </TextField>

            <Button
              type="submit"
              variant="primary"
              fullWidth
              isDisabled={loading}
              className="h-10.5 mt-1 font-semibold text-sm rounded-xl bg-[#635BFF] hover:bg-[#4F46E5] active:bg-[#4338CA] text-white! focus:outline-none focus:ring-2 focus:ring-[#8B83FF] focus:ring-offset-2 focus:ring-offset-(--surface) transition-all shadow-sm hover:shadow-md disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2 text-white">
                  <Spinner size="sm" color="current" />
                  <span>
                    {mode === "signin"
                      ? "Signing In..."
                      : "Creating Account..."}
                  </span>
                </span>
              ) : (
                <span className="text-white">
                  {mode === "signin" ? "Sign In" : "Create Account"}
                </span>
              )}
            </Button>
          </form>

          {mode === "signin" ? (
            <>
              {/* Divider */}
              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-(--border)" />
                </div>
                <div className="relative flex justify-center text-[11px]">
                  <span className="px-3 bg-(--surface) text-(--text-muted) font-medium uppercase tracking-wider">
                    Quick Demo Access
                  </span>
                </div>
              </div>

              {/* Quick Demo Access */}
              <div className="space-y-2">
                <div
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2"
                  role="list"
                  aria-label="Demo accounts"
                >
                  {DEMO_ACCOUNTS.map((account) => (
                    <div key={account.email} role="listitem">
                      <DemoAccountCard
                        account={account}
                        onDemoLogin={submitLogin}
                        loading={loading}
                      />
                    </div>
                  ))}
                </div>
                <p className="flex items-center justify-center gap-1.5 text-[11px] text-(--text-muted) pt-1">
                  <Shield className="h-3 w-3 text-[#635BFF] dark:text-[#8B83FF]" />
                  <span>Protected by PayVibe session encryption &amp; RBAC</span>
                  <Lock className="h-3 w-3 text-(--text-muted)" />
                </p>
              </div>
            </>
          ) : (
            <div className="pt-1 space-y-2.5">
              <p className="text-center text-xs text-(--text-secondary)">
                Already have a PayVibe account?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("signin")}
                  className="font-semibold text-[#635BFF] dark:text-[#8B83FF] hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </p>
              <p className="flex items-center justify-center gap-1.5 text-[11px] text-(--text-muted)">
                <Shield className="h-3 w-3 text-[#635BFF] dark:text-[#8B83FF]" />
                <span>Protected by PayVibe session encryption &amp; RBAC</span>
                <Lock className="h-3 w-3 text-(--text-muted)" />
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
