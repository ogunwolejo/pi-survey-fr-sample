"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Users, UserCheck, Star, TrendingUp, Plus, Download, X } from "lucide-react";
import { api } from "@/src/lib/api-client";
import { useDashboard } from "@/src/hooks/useDashboard";
import { MetricCard, MetricCardGroup } from "@/src/components/shared/MetricCard";
import { DataTable } from "@/src/components/shared/DataTable";
import { StatusBadge } from "@/src/components/shared/StatusBadge";
import { Skeleton } from "@/src/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import type { ColumnDef } from "@tanstack/react-table";

interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  customerType: string;
  company?: string;
  vip: boolean;
  totalOrders: number;
  lastOrderDate?: string;
}

interface ContactSummary {
  total: number;
  active: number;
  vip: number;
  new_this_month: number;
}

interface CreateContactForm {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  customerType: string;
}

const EMPTY_FORM: CreateContactForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  customerType: "individual",
};

export default function ContactsPage() {
  const router = useRouter();
  const [summary, setSummary] = useState<ContactSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("");
  const [vipFilter, setVipFilter] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<CreateContactForm>(EMPTY_FORM);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [exportLoading, setExportLoading] = useState(false);

  const filters = useMemo(() => {
    const f: Record<string, string> = {};
    if (typeFilter) f.customerType = typeFilter;
    if (vipFilter) f.vip = "true";
    return Object.keys(f).length > 0 ? f : undefined;
  }, [typeFilter, vipFilter]);

  const {
    data: contacts,
    loading,
    error,
    search,
    setSearch,
    page,
    setPage,
    limit,
    setLimit,
    total,
    refetch,
  } = useDashboard<Contact>("/api/contacts", filters, { tableKey: "contacts" });

  const fetchSummary = useCallback(() => {
    setSummaryLoading(true);
    api
      .get<ContactSummary>("/api/contacts/summary")
      .then((res) => setSummary(res.data))
      .catch(() => null)
      .finally(() => setSummaryLoading(false));
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);
    setCreateError(null);
    try {
      await api.post("/api/contacts", form);
      setShowCreate(false);
      setForm(EMPTY_FORM);
      refetch();
      fetchSummary();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Failed to create contact");
    } finally {
      setCreateLoading(false);
    }
  };

  const handleExport = async () => {
    setExportLoading(true);
    try {
      const res = await api.post<{ url: string }>("/api/contacts/export", {
        search: search || undefined,
        customerType: typeFilter || undefined,
        vip: vipFilter || undefined,
      });
      window.open(res.data.url, "_blank");
    } catch {
      // swallow
    } finally {
      setExportLoading(false);
    }
  };

  const columns: ColumnDef<Contact>[] = [
    {
      id: "name",
      header: "Name",
      cell: ({ row }) => (
        <button
          onClick={() => router.push(`/contacts/${row.original.id}`)}
          className="font-medium text-foreground hover:text-[#FF8401] text-left transition-colors"
        >
          {row.original.firstName} {row.original.lastName}
          {row.original.vip && (
            <Star className="inline ml-1.5 h-3.5 w-3.5 text-yellow-500 fill-yellow-500" />
          )}
        </button>
      ),
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ getValue }) => (
        <span className="text-sm text-muted-foreground">{getValue<string>()}</span>
      ),
    },
    {
      accessorKey: "phone",
      header: "Phone",
      cell: ({ getValue }) => (
        <span className="text-sm text-muted-foreground">{getValue<string>() || "—"}</span>
      ),
    },
    {
      accessorKey: "customerType",
      header: "Type",
      cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />,
    },
    {
      accessorKey: "company",
      header: "Company",
      cell: ({ getValue }) => (
        <span className="text-sm text-muted-foreground">{getValue<string>() || "—"}</span>
      ),
    },
    {
      accessorKey: "totalOrders",
      header: "Orders",
      cell: ({ getValue }) => (
        <span className="text-sm font-semibold tabular-nums">{getValue<number>()}</span>
      ),
    },
    {
      accessorKey: "lastOrderDate",
      header: "Last Order",
      cell: ({ getValue }) => {
        const val = getValue<string | undefined>();
        return (
          <span className="text-sm text-muted-foreground">
            {val ? new Date(val).toLocaleDateString() : "—"}
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Contacts</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage clients and stakeholders
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            disabled={exportLoading}
            className="flex items-center gap-1.5 px-3 py-2 text-sm text-muted-foreground border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {exportLoading ? "Exporting…" : "Export CSV"}
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#FF8401] text-white text-sm font-semibold rounded-lg hover:bg-[#e67700] transition-colors"
          >
            <Plus className="h-4 w-4" />
            New Contact
          </button>
        </div>
      </div>

      {error && (
        <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-4 py-3">{error}</p>
      )}

      {summaryLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
      ) : summary ? (
        <MetricCardGroup>
          <MetricCard title="Total" value={summary.total} icon={<Users className="h-5 w-5" />} />
          <MetricCard title="Active" value={summary.active} icon={<UserCheck className="h-5 w-5" />} />
          <MetricCard title="VIP" value={summary.vip} icon={<Star className="h-5 w-5" />} />
          <MetricCard
            title="New This Month"
            value={summary.new_this_month}
            icon={<TrendingUp className="h-5 w-5" />}
            trend="up"
          />
        </MetricCardGroup>
      ) : null}

      <div className="bg-card border border-border rounded-xl">
        <div className="p-4">
          <DataTable
            columns={columns}
            data={contacts}
            loading={loading}
            emptyMessage="No contacts found"
            searchPlaceholder="Search by name or email…"
            onSearch={setSearch}
            searchValue={search}
            filterSlot={
              <>
                <select
                  value={typeFilter}
                  onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
                  className="text-sm border border-input rounded-lg px-3 py-2 h-9 bg-background text-foreground focus:ring-2 focus:ring-primary focus:border-transparent"
                >
                  <option value="">All Types</option>
                  <option value="individual">Individual</option>
                  <option value="business">Business</option>
                  <option value="government">Government</option>
                </select>
                <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vipFilter}
                    onChange={(e) => { setVipFilter(e.target.checked); setPage(1); }}
                    className="rounded border-border accent-primary"
                  />
                  VIP only
                </label>
                {(typeFilter || vipFilter || search) && (
                  <button
                    onClick={() => { setTypeFilter(""); setVipFilter(false); setSearch(""); setPage(1); }}
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                    Clear filters
                  </button>
                )}
              </>
            }
            pagination={{ page, limit, total, onPageChange: setPage, onLimitChange: setLimit }}
          />
        </div>
      </div>

      {/* Create Contact Modal */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New Contact</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  value={form.firstName}
                  onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  value={form.lastName}
                  onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Customer Type</Label>
              <Select
                value={form.customerType}
                onValueChange={(v) => setForm((f) => ({ ...f, customerType: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="individual">Individual</SelectItem>
                  <SelectItem value="business">Business</SelectItem>
                  <SelectItem value="government">Government</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {createError && (
              <p className="text-sm text-destructive bg-destructive/10 rounded px-3 py-2">
                {createError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground border border-border rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createLoading}
                className="px-4 py-2 text-sm font-semibold bg-[#FF8401] text-white rounded-lg hover:bg-[#e67700] disabled:opacity-50 transition-colors"
              >
                {createLoading ? "Creating…" : "Create Contact"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
