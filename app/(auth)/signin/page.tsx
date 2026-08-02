"use client";

import { useState, useRef, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth, type VerificationMethod } from "@/src/hooks/useAuth";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";

export default function SignInPage() {
  return (
    <Suspense>
      <SignInContent />
    </Suspense>
  );
}

function SignInContent() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/quotes";
  const isExpired = searchParams.get("expired") === "1";

  const {
    loading,
    error,
    errorCode,
    step,
    setStep,
    email,
    setEmail,
    method,
    cooldownSeconds,
    checkEmail,
    requestMagicLink,
    requestOtp,
    verifyOtp,
    resend,
    reset,
  } = useAuth();

  const isPlatformDenied = errorCode === "PLATFORM_ACCESS_DENIED";

  const [emailInput, setEmailInput] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const otpInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (step === "otp_entry" && otpInputRef.current) {
      otpInputRef.current.focus();
    }
  }, [step]);

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!emailInput.trim()) return;
    await checkEmail(emailInput.trim());
  }

  async function handleMethodSelect(selectedMethod: VerificationMethod) {
    if (selectedMethod === "magic_link") {
      await requestMagicLink(emailInput.trim());
    } else {
      await requestOtp(emailInput.trim());
    }
  }

  async function handleOtpSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (otpCode.length !== 6) return;
    const result = await verifyOtp(email, otpCode);
    if (result) {
      window.location.href = callbackUrl;
    }
  }

  function handleOtpChange(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 6);
    setOtpCode(digits);
  }

  async function handleResend() {
    if (!method || cooldownSeconds > 0) return;
    await resend(email, method);
  }

  function handleBack() {
    setOtpCode("");
    reset();
    setEmailInput("");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        {/* Brand header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
            <span className="text-xl font-bold text-primary-foreground">Pi</span>
          </div>
          <h1 className="text-2xl font-bold text-foreground">Pi Surveying Portal</h1>
          <p className="mt-1 text-muted-foreground">
            {step === "email" && "Sign in to your account"}
            {step === "method" && "Choose how to sign in"}
            {step === "waiting" && "Check your email"}
            {step === "otp_entry" && "Enter your code"}
          </p>
        </div>

        {/* Session expired banner */}
        {isExpired && step === "email" && (
          <div className="mb-4 rounded-lg border border-warning/30 bg-warning/10 p-3 text-center text-sm text-warning">
            Your session has expired. Please sign in again.
          </div>
        )}

        <Card>
          {/* ── Step 1: Email ── */}
          {step === "email" && (
            <form onSubmit={handleEmailSubmit}>
              <CardHeader>
                <CardTitle>Welcome back</CardTitle>
                <CardDescription>
                  Enter your email to receive a sign-in link or code.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {error && (
                  <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                    {error}
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="email">Email address</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      setEmail("");
                    }}
                    required
                    autoFocus
                    autoComplete="email"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Checking account…" : "Continue"}
                </Button>
                <Button type="button" variant="ghost" className="w-full" asChild>
                  <Link href="/create-account">Create the first company account</Link>
                </Button>
              </CardContent>
            </form>
          )}

          {/* ── Step 2: Method Selection ── */}
          {step === "method" && (
            <>
              <CardHeader>
                <CardTitle>How would you like to sign in?</CardTitle>
                <CardDescription>
                  We&apos;ll send a verification to <strong className="text-foreground">{email}</strong>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {error && (
                  <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                    {error}
                  </div>
                )}
                <Button
                  variant="outline"
                  className="flex h-auto w-full flex-col items-start gap-1 p-4 text-left"
                  onClick={() => handleMethodSelect("magic_link")}
                  disabled={loading}
                >
                  <span className="font-medium">Email me a sign-in link</span>
                  <span className="text-xs text-muted-foreground">
                    Click the link in your email to sign in instantly
                  </span>
                </Button>
                <Button
                  variant="outline"
                  className="flex h-auto w-full flex-col items-start gap-1 p-4 text-left"
                  onClick={() => handleMethodSelect("otp")}
                  disabled={loading}
                >
                  <span className="font-medium">Send me a code</span>
                  <span className="text-xs text-muted-foreground">
                    Enter a 6-digit code from your email
                  </span>
                </Button>
                <button
                  type="button"
                  onClick={handleBack}
                  className="mt-2 w-full text-center text-sm text-muted-foreground hover:text-primary"
                >
                  Use a different email
                </button>
              </CardContent>
            </>
          )}

          {/* ── Step 3: Magic Link Waiting ── */}
          {step === "waiting" && (
            <>
              <CardHeader className="text-center">
                <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                  <svg
                    className="h-7 w-7 text-primary"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75"
                    />
                  </svg>
                </div>
                <CardTitle>Check your email</CardTitle>
                <CardDescription>
                  We sent a sign-in link to{" "}
                  <strong className="text-foreground">{email}</strong>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-center">
                <p className="text-sm text-muted-foreground">
                  Click the link in the email to sign in. The link expires in 15 minutes.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={cooldownSeconds > 0 || loading}
                    className="text-sm text-muted-foreground hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {cooldownSeconds > 0
                      ? `Resend in ${cooldownSeconds}s`
                      : "Didn't receive it? Resend"}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleBack}
                  className="text-sm text-muted-foreground hover:text-primary"
                >
                  Use a different email or method
                </button>
              </CardContent>
            </>
          )}

          {/* ── Step 4: OTP Code Entry ── */}
          {step === "otp_entry" && (
            <form onSubmit={handleOtpSubmit}>
              <CardHeader className="text-center">
                <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                  <svg
                    className="h-7 w-7 text-primary"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
                    />
                  </svg>
                </div>
                <CardTitle>Enter your code</CardTitle>
                <CardDescription>
                  We sent a 6-digit code to{" "}
                  <strong className="text-foreground">{email}</strong>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {error && isPlatformDenied && (
                  <div className="rounded-lg border border-warning/30 bg-warning/10 p-4 text-sm text-warning space-y-2">
                    <p className="font-semibold">Mobile access only</p>
                    <p>{error}</p>
                  </div>
                )}
                {error && !isPlatformDenied && (
                  <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                    {error}
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="otp" className="sr-only">
                    Verification code
                  </Label>
                  <Input
                    ref={otpInputRef}
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="000000"
                    value={otpCode}
                    onChange={(e) => handleOtpChange(e.target.value)}
                    maxLength={6}
                    className="text-center text-2xl font-mono tracking-[0.5em]"
                  />
                  <p className="text-center text-xs text-muted-foreground">
                    The code expires in 10 minutes.
                  </p>
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={otpCode.length !== 6 || loading}
                >
                  {loading ? "Verifying..." : "Verify code"}
                </Button>
                <div className="flex flex-col items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={cooldownSeconds > 0 || loading}
                    className="text-sm text-muted-foreground hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {cooldownSeconds > 0
                      ? `Resend in ${cooldownSeconds}s`
                      : "Didn't receive it? Resend"}
                  </button>
                  <button
                    type="button"
                    onClick={handleBack}
                    className="text-sm text-muted-foreground hover:text-primary"
                  >
                    Use a different email or method
                  </button>
                </div>
              </CardContent>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
