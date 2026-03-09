"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { CheckCircle, AlertCircle, ArrowRight, UserCheck } from "lucide-react";

import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";

interface ProposalSignatureProps {
  isSigned: boolean;
  signedAt?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ProposalSignature({
  isSigned,
  signedAt,
}: ProposalSignatureProps) {
  const router = useRouter();
  const params = useParams<{ token: string }>();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});

  function validate(): boolean {
    const next: { name?: string; email?: string } = {};
    if (!name.trim()) next.name = "Full name is required";
    if (!email.trim()) {
      next.email = "Email is required";
    } else if (!EMAIL_RE.test(email.trim())) {
      next.email = "Enter a valid email address";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleContinue() {
    if (!validate()) return;
    sessionStorage.setItem(
      `proposal-signer-${params?.token}`,
      JSON.stringify({ name: name.trim(), email: email.trim() }),
    );
    router.push(`/proposal/${params?.token}/sign`);
  }

  if (isSigned) {
    return (
      <Card className="border-green-200 bg-green-50/50">
        <CardContent className="flex flex-col items-center text-center py-8">
          <div className="flex items-center justify-center w-14 h-14 rounded-full bg-green-100 mb-4">
            <CheckCircle className="size-7 text-green-600" />
          </div>
          <h3 className="text-lg font-semibold text-green-900 mb-1">
            Proposal Signed
          </h3>
          {signedAt && (
            <p className="text-sm text-green-700">
              Signed at{" "}
              {new Date(signedAt).toLocaleString("en-US", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-orange-50">
            <UserCheck className="size-4 text-[#FF8401]" />
          </div>
          <div>
            <CardTitle className="text-lg">Accept This Proposal</CardTitle>
            <p className="text-sm text-zinc-500">
              Enter your details to proceed to signing.
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label
              htmlFor="signer-name"
              className="text-sm font-medium text-zinc-700"
            >
              Full Name *
            </Label>
            <Input
              id="signer-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name)
                  setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="Your full legal name"
              aria-invalid={!!errors.name}
            />
            {errors.name && (
              <p className="text-xs text-red-600">{errors.name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="signer-email"
              className="text-sm font-medium text-zinc-700"
            >
              Email Address *
            </Label>
            <Input
              id="signer-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email)
                  setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              placeholder="you@example.com"
              aria-invalid={!!errors.email}
            />
            {errors.email && (
              <p className="text-xs text-red-600">{errors.email}</p>
            )}
          </div>
        </div>

        <Button
          onClick={handleContinue}
          className="w-full bg-[#FF8401] hover:bg-[#E67601] text-white h-11"
        >
          Continue to Sign
          <ArrowRight className="size-4 ml-2" />
        </Button>
      </CardContent>
    </Card>
  );
}
