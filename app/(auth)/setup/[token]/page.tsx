"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { api, setAuthToken } from "@/src/lib/api-client";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Button } from "@/src/components/ui/button";
import { Skeleton } from "@/src/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";

interface InviteDetails {
  name: string;
  email: string;
  role: string;
  team?: string;
  platformAccess?: string;
}

interface SetupResponse {
  user: { id: string };
  session: { token: string; expiresAt: string };
}

type SetupStep = "loading" | "error" | "form" | "done";

export default function AccountSetupPage() {
  const params = useParams<{ token: string }>();
  const [invite, setInvite] = useState<InviteDetails | null>(null);
  const [step, setStep] = useState<SetupStep>("loading");
  const [tokenError, setTokenError] = useState<string | null>(null);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const needsPassword =
    invite?.platformAccess === "mobile" || invite?.platformAccess === "both";

  useEffect(() => {
    if (!params.token) return;
    api
      .get<InviteDetails>(`/api/auth/setup/${params.token}`, { authRequired: false })
      .then((res) => {
        setInvite(res.data);
        setStep("form");
      })
      .catch((err) => {
        setTokenError(err instanceof Error ? err.message : "Invalid or expired invitation link");
        setStep("error");
      });
  }, [params.token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (password && password.length < 8) {
      setFormError("Password must be at least 8 characters");
      return;
    }

    if (password && password !== confirmPassword) {
      setFormError("Passwords do not match");
      return;
    }

    if (needsPassword && !password) {
      setFormError("Password is required for mobile app access");
      return;
    }

    setSubmitting(true);
    try {
      const body: Record<string, string> = {};
      if (password) {
        body["password"] = password;
        body["confirmPassword"] = confirmPassword;
      }

      const res = await api.post<SetupResponse>(
        `/api/auth/setup/${params.token}`,
        body,
        { authRequired: false },
      );

      if (res.data?.session?.token) {
        setAuthToken(res.data.session.token);
        if (typeof document !== "undefined") {
          document.cookie = `pi_auth=1; path=/; max-age=${7 * 24 * 3600}; SameSite=Lax`;
        }
      }

      setStep("done");
      setTimeout(() => {
        window.location.href = "/quotes";
      }, 1500);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to complete setup");
    } finally {
      setSubmitting(false);
    }
  }

  const platformLabel =
    invite?.platformAccess === "mobile"
      ? "Mobile App"
      : invite?.platformAccess === "both"
        ? "Web & Mobile"
        : "Web Portal";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md">
        {/* Brand header */}
        <div className="mb-8 flex items-center justify-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
            <span className="select-none text-xl font-bold leading-none text-primary-foreground">Pi</span>
          </div>
          <div>
            <div className="text-lg font-bold leading-tight text-foreground">Pi Surveying</div>
            <div className="text-xs text-muted-foreground">Account Setup</div>
          </div>
        </div>

        {/* Loading */}
        {step === "loading" && (
          <Card>
            <CardContent className="space-y-4 p-8">
              <Skeleton className="mx-auto h-6 w-48" />
              <Skeleton className="mx-auto h-4 w-64" />
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </CardContent>
          </Card>
        )}

        {/* Error */}
        {step === "error" && (
          <Card className="border-destructive/30">
            <CardHeader className="text-center">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
                <svg className="h-6 w-6 text-destructive" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </div>
              <CardTitle>Link Invalid or Expired</CardTitle>
              <CardDescription>{tokenError}</CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-sm text-muted-foreground">
                Please contact your administrator to send a new invitation.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Setup form */}
        {step === "form" && invite && (
          <Card>
            <CardHeader className="text-center">
              <CardTitle>Welcome, {invite.name.split(" ")[0]}!</CardTitle>
              <CardDescription>
                Set up your account to join as{" "}
                <strong className="capitalize text-foreground">{invite.role.replace(/_/g, " ")}</strong>
                {invite.team && (
                  <> on <strong className="text-foreground">{invite.team}</strong></>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Account summary */}
                <div className="rounded-xl bg-muted p-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Name</span>
                    <span className="font-medium">{invite.name}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Email</span>
                    <span className="font-medium">{invite.email}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Access</span>
                    <span className="font-medium">{platformLabel}</span>
                  </div>
                </div>

                {/* Password fields */}
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="setup-pw">
                      Password
                      {!needsPassword && (
                        <span className="ml-1 text-xs font-normal text-muted-foreground">(optional)</span>
                      )}
                    </Label>
                    <div className="relative">
                      <Input
                        id="setup-pw"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={needsPassword ? "Required for mobile sign-in" : "Optional — you can sign in via email"}
                        required={needsPassword}
                        minLength={8}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {password && (
                    <div className="space-y-1.5">
                      <Label htmlFor="setup-pw-confirm">Confirm Password</Label>
                      <Input
                        id="setup-pw-confirm"
                        type={showPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your password"
                        required
                        minLength={8}
                      />
                    </div>
                  )}

                  {needsPassword && (
                    <p className="text-xs text-muted-foreground">
                      A password is required to sign in to the mobile app.
                    </p>
                  )}

                  {!needsPassword && !password && (
                    <p className="text-xs text-muted-foreground">
                      Web-only users can sign in with a magic link or code sent to your email. Set a password now if you prefer.
                    </p>
                  )}
                </div>

                {formError && (
                  <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                    {formError}
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? "Setting up..." : "Activate Account"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Done */}
        {step === "done" && (
          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-green-50 dark:bg-green-950">
                <svg className="h-7 w-7 text-green-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                </svg>
              </div>
              <CardTitle>Account Activated!</CardTitle>
              <CardDescription>Redirecting you to the portal...</CardDescription>
            </CardHeader>
          </Card>
        )}
      </div>
    </div>
  );
}
