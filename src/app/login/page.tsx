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
import { Eye, EyeOff, Shield, User, Briefcase, Crown } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/redux/hook";
import { setAuthError } from "@/redux/features/auth/auth.slice";
import {
  selectAuthError,
  selectAuthLoading,
  setAuthLoading,
} from "@/redux/features/auth";
import { UserRole } from "@/types/auth.type";

function getDashboardRoute(role?: UserRole) {
  if (role === "admin") return "/dashboard/admin";
  if (role === "bank-staff") return "/dashboard/staff";
  return "/dashboard/customer";
}

interface DemoAccount {
  role: string;
  email: string;
  password: string;
  icon: React.ReactNode;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  { role: "Admin", email: "admin@payvibe.com", password: "admin123456", icon: <Crown className="h-3.5 w-3.5" /> },
  { role: "Customer", email: "customer@payvibe.com", password: "customer123456", icon: <User className="h-3.5 w-3.5" /> },
  { role: "Staff", email: "staff@payvibe.com", password: "123456", icon: <Briefcase className="h-3.5 w-3.5" /> },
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
      className="group w-full flex sm:flex-col items-center sm:items-start gap-2.5 sm:gap-1.5 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--brand-primary-light)] hover:bg-[var(--surface-secondary)] hover:shadow-sm transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-light)] cursor-pointer disabled:opacity-50"
      aria-label={`Sign in as ${account.role} demo account`}
    >
      <div className="flex items-center gap-2 w-full">
        <div
          className="flex items-center justify-center w-7 h-7 rounded-lg bg-[var(--primary-soft)] text-[var(--primary)] transition-colors group-hover:bg-[var(--primary)] group-hover:text-white shrink-0"
          aria-hidden="true"
        >
          {account.icon}
        </div>
        <span className="font-semibold text-[var(--text-primary)] text-xs truncate">
          {account.role}
        </span>
      </div>
      <p className="text-[11px] text-[var(--text-muted)] font-mono truncate w-full text-left hidden sm:block">
        {account.email}
      </p>
      <span className="text-[11px] text-[var(--text-muted)] font-mono truncate sm:hidden ml-auto">
        {account.email}
      </span>
    </button>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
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

  const toggleMode = () => {
    dispatch(setAuthError(null));
    setMode((prev) => (prev === "signin" ? "signup" : "signin"));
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
        dispatch(setAuthError("Invalid email or password."));
        return;
      }

      const session = await getSession();
      router.push(getDashboardRoute(session?.user?.role));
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

    if (!trimmedName || !trimmedEmail || password.length < 6) {
      dispatch(
        setAuthError(
          "Full name, valid email, and password (minimum 6 characters) are required.",
        ),
      );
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
          email: trimmedEmail,
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        dispatch(
          setAuthError(data?.error || "Unable to create account. Please try again."),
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
      router.push(getDashboardRoute(session?.user?.role));
      router.refresh();
    } catch {
      dispatch(setAuthError("Unable to create account right now. Please try again."));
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
    <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-4 sm:py-6 bg-[var(--bg-app)] relative overflow-hidden">
      {/* Subtle background accent gradient */}
      <div
        className="absolute inset-0 bg-gradient-to-br from-[var(--brand-primary)]/5 via-transparent to-[var(--brand-primary-light)]/5 pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute top-1/4 left-1/4 w-80 h-80 rounded-full bg-[var(--brand-primary)]/10 blur-3xl pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-[var(--brand-primary-light)]/10 blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      <Card className="relative w-full max-w-[430px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl p-5 sm:p-6 transition-shadow hover:shadow-2xl">
        <CardHeader className="flex flex-col items-center text-center gap-1 p-0 pb-3">
          <CardTitle className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {mode === "signin" ? "Welcome Back" : "Create Account"}
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm text-[var(--text-secondary)]">
            {mode === "signin"
              ? "Sign in to access your PayVibe account"
              : "Open a customer account with PayVibe"}
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            {error && (
              <Alert
                status="danger"
                className="w-full rounded-lg border-[var(--error)]/30 bg-[var(--error)]/10 py-2"
                role="alert"
              >
                <AlertIndicator className="text-[var(--error)]" />
                <AlertContent>
                  <AlertTitle className="text-xs sm:text-sm font-medium text-[var(--error)]">
                    {error}
                  </AlertTitle>
                </AlertContent>
              </Alert>
            )}

            {mode === "signup" && (
              <TextField
                name="name"
                type="text"
                isRequired
                value={name}
                onChange={setName}
                className="flex flex-col gap-1 w-full"
              >
                <Label className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
                  Full Name
                </Label>
                <Input
                  id="name"
                  autoComplete="name"
                  placeholder="John Doe"
                  required
                  className="w-full h-10 px-3.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:!border-[var(--primary)] data-[focused=true]:!border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 transition-all"
                  autoFocus
                />
              </TextField>
            )}

            <TextField
              name="email"
              type="email"
              isRequired
              value={email}
              onChange={setEmail}
              className="flex flex-col gap-1 w-full"
            >
              <Label className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
                Email Address
              </Label>
              <Input
                id="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                className="w-full h-10 px-3.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:!border-[var(--primary)] data-[focused=true]:!border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 transition-all"
                autoFocus={mode === "signin"}
              />
            </TextField>

            <TextField
              name="password"
              type={showPassword ? "text" : "password"}
              isRequired
              value={password}
              onChange={setPassword}
              className="flex flex-col gap-1 w-full"
            >
              <Label className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
                Password
              </Label>
              <div className="relative w-full">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  placeholder={mode === "signin" ? "••••••••" : "Minimum 6 characters"}
                  required
                  className="w-full h-10 px-3.5 pr-11 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:!border-[var(--primary)] data-[focused=true]:!border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 text-[var(--text-muted)] hover:text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 rounded-md transition-colors p-1 cursor-pointer"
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
              className="h-10 mt-1 font-semibold text-sm rounded-lg bg-[#635BFF] hover:bg-[#4F46E5] active:bg-[#4338CA] !text-white focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-light)] focus:ring-offset-2 focus:ring-offset-[var(--surface)] transition-all shadow-sm hover:shadow-md disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2 text-white">
                  <Spinner size="sm" color="current" />
                  <span>{mode === "signin" ? "Signing In..." : "Creating Account..."}</span>
                </span>
              ) : (
                <span className="text-white">
                  {mode === "signin" ? "Sign In" : "Sign Up"}
                </span>
              )}
            </Button>
          </form>

          {/* Sign Up / Sign In Switch */}
          <p className="mt-3 text-center text-xs sm:text-sm text-[var(--text-secondary)]">
            {mode === "signin" ? "Don't have an account? " : "Already have an account? "}
            <button
              type="button"
              onClick={toggleMode}
              className="text-[var(--primary)] hover:underline font-semibold cursor-pointer focus:outline-none focus:underline"
            >
              {mode === "signin" ? "Sign Up" : "Sign In"}
            </button>
          </p>

          {/* Divider */}
          <div className="relative my-3.5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[var(--border)]" />
            </div>
            <div className="relative flex justify-center text-[11px]">
              <span className="px-3 bg-[var(--surface)] text-[var(--text-muted)] font-medium uppercase tracking-wider">
                Or continue with demo
              </span>
            </div>
          </div>

          {/* Quick Demo Access */}
          <div>
            <div className="flex items-center justify-center gap-1.5 mb-2.5">
              <Shield className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Quick Demo Access
              </span>
            </div>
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
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
