import { PortalShell } from "@/src/components/shared/PortalShell";

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <PortalShell>{children}</PortalShell>
    </div>
  );
}
