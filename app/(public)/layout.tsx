import type { ReactNode } from "react";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col">
      {/* Brand header */}
      <header className="bg-[#FF8401] shadow-sm">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-3">
          {/* Pi logo mark */}
          <div className="flex items-center justify-center w-9 h-9 bg-white/20 rounded-lg shrink-0">
            <span className="text-white font-bold text-lg leading-none select-none">π</span>
          </div>
          <div>
            <div className="text-white font-bold text-lg leading-tight tracking-tight">
              Pi Surveying
            </div>
            <div className="text-orange-100 text-xs leading-tight">
              Licensed Land Surveyors
            </div>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200 py-6 mt-8">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center text-xs text-zinc-400 space-y-1">
          <p>
            © {new Date().getFullYear()} Pi Surveying. All rights reserved.
          </p>
          <p>
            Questions?{" "}
            <a
              href="mailto:info@pisurveying.com"
              className="text-[#FF8401] hover:underline"
            >
              info@pisurveying.com
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
