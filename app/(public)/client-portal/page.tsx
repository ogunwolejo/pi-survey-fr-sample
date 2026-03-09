"use client";

import { useState } from "react";
import { Mail, ArrowRight, Loader2, CheckCircle2 } from "lucide-react";
import { api } from "@/src/lib/api-client";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";

export default function ClientPortalPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.post("/api/client-portal/magic-link", { email }, { authRequired: false });
    } catch {
      // intentionally swallow — always show success
    } finally {
      setLoading(false);
      setSubmitted(true);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col">
      {/* Brand header */}
      <header className="bg-[#FF8401] shadow-sm">
        <div className="max-w-xl mx-auto px-4 sm:px-6 py-5 flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 bg-white/20 rounded-xl shrink-0">
            <span className="text-white font-bold text-xl leading-none select-none">π</span>
          </div>
          <div>
            <div className="text-white font-bold text-lg leading-tight">Pi Surveying</div>
            <div className="text-orange-100 text-xs">Client Portal</div>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-12">
        <div className="w-full max-w-md">
          {submitted ? (
            <div className="bg-white border border-zinc-200 rounded-2xl p-8 shadow-sm text-center space-y-4">
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-green-50 rounded-2xl flex items-center justify-center">
                  <CheckCircle2 className="h-8 w-8 text-green-600" />
                </div>
              </div>
              <div>
                <h2 className="text-xl font-bold text-zinc-900">Check your inbox</h2>
                <p className="text-sm text-zinc-500 mt-2 leading-relaxed">
                  If an account exists for <strong className="text-zinc-700">{email}</strong>,
                  you&rsquo;ll receive a secure link to access your orders shortly.
                </p>
              </div>
              <p className="text-xs text-zinc-400">
                Didn&rsquo;t receive it? Check your spam folder or{" "}
                <button
                  onClick={() => { setSubmitted(false); setEmail(""); }}
                  className="text-[#FF8401] hover:underline font-medium"
                >
                  try again
                </button>
                .
              </p>
            </div>
          ) : (
            <div className="bg-white border border-zinc-200 rounded-2xl p-8 shadow-sm">
              <div className="text-center mb-8">
                <div className="flex justify-center mb-4">
                  <div className="w-14 h-14 bg-orange-50 rounded-2xl flex items-center justify-center">
                    <Mail className="h-7 w-7 text-[#FF8401]" />
                  </div>
                </div>
                <h1 className="text-2xl font-bold text-zinc-900">Access Your Orders</h1>
                <p className="text-sm text-zinc-500 mt-2 leading-relaxed">
                  Enter your email address and we&rsquo;ll send you a secure link to view
                  your survey orders and documents.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-sm font-medium text-zinc-700">
                    Email Address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    autoFocus
                    className="h-11"
                  />
                </div>

                {error && (
                  <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
                )}

                <button
                  type="submit"
                  disabled={loading || !email}
                  className="w-full h-11 flex items-center justify-center gap-2 bg-[#FF8401] text-white font-semibold rounded-xl hover:bg-[#e67700] disabled:opacity-50 transition-colors text-sm"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      Send Secure Link
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

              <p className="text-center text-xs text-zinc-400 mt-6">
                No password required. Links expire after 24 hours.
              </p>
            </div>
          )}
        </div>
      </main>

      <footer className="border-t border-zinc-200 py-6">
        <div className="max-w-xl mx-auto px-4 sm:px-6 text-center text-xs text-zinc-400 space-y-1">
          <p>© {new Date().getFullYear()} Pi Surveying. All rights reserved.</p>
          <p>
            Questions?{" "}
            <a href="mailto:info@pisurveying.com" className="text-[#FF8401] hover:underline">
              info@pisurveying.com
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
