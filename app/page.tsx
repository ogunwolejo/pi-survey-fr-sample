"use client";

import { useEffect } from "react";

export default function Home() {
  useEffect(() => {
    const hasToken = typeof window !== "undefined" && localStorage.getItem("pi_auth_token");
    window.location.href = hasToken ? "/quotes" : "/signin";
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}
