"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api } from "@/src/lib/api-client";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";

const ROLE_OPTIONS = [
  ["admin", "Admin"],
  ["office_manager", "Office Manager"],
  ["crew_manager", "Crew Manager"],
  ["pls_reviewer", "PLS Reviewer"],
  ["pls_assistant", "PLS Assistant"],
  ["field_crew", "Field Crew"],
  ["drafter", "Drafter"],
  ["shipping_admin", "Shipping Admin"],
] as const;

type StaffMember = {
  name: string;
  email: string;
  title: string;
  role: string;
};

const emptyStaffMember = (): StaffMember => ({ name: "", email: "", title: "", role: "admin" });

export default function CreateAccountPage() {
  const [superAdmin, setSuperAdmin] = useState({ name: "", email: "", title: "Super Admin" });
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [complete, setComplete] = useState(false);
  const hasRequiredSuperAdmin = Boolean(
    superAdmin.name.trim() && superAdmin.email.trim() && superAdmin.title.trim(),
  );

  function updateStaff(index: number, field: keyof StaffMember, value: string) {
    setStaff((members) => members.map((member, i) => i === index ? { ...member, [field]: value } : member));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.post("/api/auth/bootstrap", {
        super_admin: superAdmin,
        staff: staff.map((member) => ({
          ...member,
          platform_access: "both",
          team: "both",
        })),
      }, { authRequired: false });
      setComplete(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create the accounts.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-2xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
            <span className="text-xl font-bold text-primary-foreground">Pi</span>
          </div>
          <h1 className="text-2xl font-bold text-foreground">Create your company account</h1>
          <p className="mt-1 text-muted-foreground">Set up the required super admin, then optionally invite your team with passwordless sign-in.</p>
        </div>

        <Card>
          {complete ? (
            <>
              <CardHeader className="text-center">
                <CardTitle>Check your email</CardTitle>
                <CardDescription>Every account has received a magic sign-in link. There are no passwords to set up.</CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" asChild><Link href="/signin">Go to sign in</Link></Button>
              </CardContent>
            </>
          ) : (
            <form onSubmit={submit}>
              <CardHeader>
                <CardTitle>Account setup</CardTitle>
                <CardDescription>The first account is the required super admin. Add team members now, or invite them later from Settings.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-7">
                {error && <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}

                <section className="space-y-4">
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
                    <p className="text-sm font-medium text-foreground">Required role: Super admin (at least 1 user)</p>
                    <p className="mt-1 text-sm text-muted-foreground">A super admin has full access to company configuration and staff. Account setup cannot continue until these details are complete.</p>
                  </div>
                  <div><h2 className="font-medium text-foreground">Super admin</h2><p className="text-sm text-muted-foreground">This is the required first account.</p></div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2"><Label htmlFor="admin-name">Full name</Label><Input id="admin-name" value={superAdmin.name} onChange={(e) => setSuperAdmin({ ...superAdmin, name: e.target.value })} autoComplete="name" required /></div>
                    <div className="space-y-2"><Label htmlFor="admin-email">Email address</Label><Input id="admin-email" type="email" value={superAdmin.email} onChange={(e) => setSuperAdmin({ ...superAdmin, email: e.target.value })} autoComplete="email" required /></div>
                  </div>
                  <div className="space-y-2"><Label htmlFor="admin-title">Title</Label><Input id="admin-title" value={superAdmin.title} onChange={(e) => setSuperAdmin({ ...superAdmin, title: e.target.value })} required /></div>
                </section>

                <section className="space-y-4 border-t pt-6">
                  <div className="flex items-start justify-between gap-4"><div><h2 className="font-medium text-foreground">Team members</h2><p className="text-sm text-muted-foreground">Optional during initial setup — add the people who fill your company roles now, or invite them later.</p></div><Button type="button" variant="outline" size="sm" onClick={() => setStaff((members) => [...members, emptyStaffMember()])}><Plus className="mr-1 h-4 w-4" /> Add role</Button></div>
                  {staff.map((member, index) => (
                    <div key={index} className="space-y-4 rounded-lg border p-4">
                      <div className="flex items-center justify-between"><p className="text-sm font-medium">Team member {index + 1}</p><Button type="button" variant="ghost" size="icon" aria-label={`Remove team member ${index + 1}`} onClick={() => setStaff((members) => members.filter((_, i) => i !== index))}><Trash2 className="h-4 w-4" /></Button></div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2"><Label htmlFor={`staff-name-${index}`}>Full name</Label><Input id={`staff-name-${index}`} value={member.name} onChange={(e) => updateStaff(index, "name", e.target.value)} required /></div>
                        <div className="space-y-2"><Label htmlFor={`staff-email-${index}`}>Email address</Label><Input id={`staff-email-${index}`} type="email" value={member.email} onChange={(e) => updateStaff(index, "email", e.target.value)} required /></div>
                        <div className="space-y-2"><Label htmlFor={`staff-title-${index}`}>Title</Label><Input id={`staff-title-${index}`} value={member.title} onChange={(e) => updateStaff(index, "title", e.target.value)} required /></div>
                        <div className="space-y-2"><Label>System role</Label><Select value={member.role} onValueChange={(value) => updateStaff(index, "role", value)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{ROLE_OPTIONS.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></div>
                      </div>
                    </div>
                  ))}
                </section>
                <Button type="submit" className="w-full" disabled={loading || !hasRequiredSuperAdmin}>{loading ? "Creating accounts…" : hasRequiredSuperAdmin ? "Create accounts and send magic links" : "Complete the required Super admin details"}</Button>
                <p className="text-center text-sm text-muted-foreground">Already have an account? <Link href="/signin" className="text-primary hover:underline">Sign in</Link></p>
              </CardContent>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
