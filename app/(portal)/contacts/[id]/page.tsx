"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Star, Save, Loader2 } from "lucide-react";
import { api } from "@/src/lib/api-client";
import { StatusBadge } from "@/src/components/shared/StatusBadge";
import { DataTable } from "@/src/components/shared/DataTable";
import { Skeleton } from "@/src/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Switch } from "@/src/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { AddressAutocomplete, type ParsedAddress } from "@/src/components/shared/AddressAutocomplete";
import type { ColumnDef } from "@tanstack/react-table";

interface ContactDetail {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  customerType: string;
  company?: string;
  vip: boolean;
  mailingAddress?: string;
  mailingCity?: string;
  mailingState?: string;
  mailingZip?: string;
  createdAt: string;
}

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  createdAt: string;
}

interface Company {
  id: string;
  name: string;
  role: string;
}

interface ActivityEvent {
  id: string;
  type: string;
  description: string;
  createdAt: string;
  actor?: string;
}

export default function ContactDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [contact, setContact] = useState<ContactDetail | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("profile");

  const fetchContact = useCallback(async () => {
    try {
      const res = await api.get<ContactDetail>(`/api/contacts/${params.id}`);
      setContact(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load contact");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  const fetchTabData = useCallback(
    async (tab: string) => {
      try {
        if (tab === "orders") {
          const res = await api.get<Order[]>(`/api/contacts/${params.id}/orders`);
          setOrders(Array.isArray(res.data) ? res.data : []);
        } else if (tab === "companies") {
          const res = await api.get<Company[]>(`/api/contacts/${params.id}/companies`);
          setCompanies(Array.isArray(res.data) ? res.data : []);
        } else if (tab === "activity") {
          const res = await api.get<ActivityEvent[]>(`/api/contacts/${params.id}/activity`);
          setActivity(Array.isArray(res.data) ? res.data : []);
        }
      } catch {
        // swallow per-tab errors
      }
    },
    [params.id]
  );

  useEffect(() => {
    fetchContact();
  }, [fetchContact]);

  useEffect(() => {
    fetchTabData(activeTab);
  }, [activeTab, fetchTabData]);

  const handleSave = async () => {
    if (!contact) return;
    setSaving(true);
    setSaveError(null);
    try {
      await api.put(`/api/contacts/${params.id}`, {
        firstName: contact.firstName,
        lastName: contact.lastName,
        email: contact.email,
        phone: contact.phone,
        customerType: contact.customerType,
        company: contact.company,
        vip: contact.vip,
        mailingAddress: contact.mailingAddress,
        mailingCity: contact.mailingCity,
        mailingState: contact.mailingState,
        mailingZip: contact.mailingZip,
      });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const orderColumns: ColumnDef<Order>[] = [
    {
      accessorKey: "orderNumber",
      header: "Order #",
      cell: ({ getValue }) => (
        <span className="font-mono text-sm font-semibold text-[#FF8401]">{getValue<string>()}</span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />,
    },
    {
      accessorKey: "total",
      header: "Total",
      cell: ({ getValue }) => (
        <span className="text-sm font-semibold tabular-nums">
          ${(getValue<number>() / 100).toFixed(2)}
        </span>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Date",
      cell: ({ getValue }) => (
        <span className="text-sm text-muted-foreground">
          {new Date(getValue<string>()).toLocaleDateString()}
        </span>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (error || !contact) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <p className="text-destructive">{error ?? "Contact not found"}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div className="flex items-start gap-3">
          <button
            onClick={() => router.back()}
            className="mt-1 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-foreground tracking-tight">
                {contact.firstName} {contact.lastName}
              </h1>
              {contact.vip && <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />}
            </div>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <StatusBadge status={contact.customerType} />
              <span className="text-sm text-muted-foreground">{contact.email}</span>
            </div>
          </div>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#FF8401] text-white text-sm font-semibold rounded-lg hover:bg-[#e67700] disabled:opacity-50 transition-colors"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saving ? "Saving…" : "Save Changes"}
        </button>
      </div>

      {saveError && (
        <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-4 py-3">{saveError}</p>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
          <TabsTrigger value="orders">Orders</TabsTrigger>
          <TabsTrigger value="companies">Companies</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        {/* Profile Tab */}
        <TabsContent value="profile" className="mt-6">
          <div className="bg-card border border-border rounded-xl p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>First Name</Label>
                <Input
                  value={contact.firstName}
                  onChange={(e) => setContact((c) => c ? { ...c, firstName: e.target.value } : c)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Last Name</Label>
                <Input
                  value={contact.lastName}
                  onChange={(e) => setContact((c) => c ? { ...c, lastName: e.target.value } : c)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={contact.email}
                  onChange={(e) => setContact((c) => c ? { ...c, email: e.target.value } : c)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input
                  type="tel"
                  value={contact.phone ?? ""}
                  onChange={(e) => setContact((c) => c ? { ...c, phone: e.target.value } : c)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Company</Label>
                <Input
                  value={contact.company ?? ""}
                  onChange={(e) => setContact((c) => c ? { ...c, company: e.target.value } : c)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Customer Type</Label>
                <Select
                  value={contact.customerType}
                  onValueChange={(v) => setContact((c) => c ? { ...c, customerType: v } : c)}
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
            </div>

            <div className="flex items-center gap-3 pt-2 border-t border-border">
              <Switch
                id="vip"
                checked={contact.vip}
                onCheckedChange={(v) => setContact((c) => c ? { ...c, vip: v } : c)}
              />
              <Label htmlFor="vip" className="flex items-center gap-1.5 cursor-pointer">
                <Star className="h-4 w-4 text-yellow-500" />
                VIP Client
              </Label>
            </div>
          </div>
        </TabsContent>

        {/* Preferences Tab */}
        <TabsContent value="preferences" className="mt-6">
          <div className="bg-card border border-border rounded-xl p-6 space-y-5">
            <h3 className="font-semibold text-foreground">Mailing Address</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <Label>Street Address</Label>
                <AddressAutocomplete
                  value={contact.mailingAddress ?? ""}
                  onChange={(e) => setContact((c) => c ? { ...c, mailingAddress: e.target.value } : c)}
                  onPlaceSelect={(address: ParsedAddress) => {
                    setContact((c) =>
                      c
                        ? {
                            ...c,
                            mailingAddress: address.street,
                            mailingCity: address.city,
                            mailingState: address.state,
                            mailingZip: address.zip,
                          }
                        : c
                    );
                  }}
                  placeholder="Start typing an address…"
                />
              </div>
              <div className="space-y-1.5">
                <Label>City</Label>
                <Input
                  value={contact.mailingCity ?? ""}
                  onChange={(e) => setContact((c) => c ? { ...c, mailingCity: e.target.value } : c)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>State</Label>
                  <Input
                    value={contact.mailingState ?? ""}
                    onChange={(e) => setContact((c) => c ? { ...c, mailingState: e.target.value } : c)}
                    maxLength={2}
                    className="uppercase"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>ZIP</Label>
                  <Input
                    value={contact.mailingZip ?? ""}
                    onChange={(e) => setContact((c) => c ? { ...c, mailingZip: e.target.value } : c)}
                  />
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Orders Tab */}
        <TabsContent value="orders" className="mt-6">
          <div className="bg-card border border-border rounded-xl p-4">
            <DataTable
              columns={orderColumns}
              data={orders}
              emptyMessage="No orders for this contact"
            />
          </div>
        </TabsContent>

        {/* Companies Tab */}
        <TabsContent value="companies" className="mt-6">
          <div className="bg-card border border-border rounded-xl divide-y divide-border">
            {companies.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                No company associations
              </p>
            ) : (
              companies.map((co) => (
                <div key={co.id} className="flex items-center justify-between px-4 py-3">
                  <span className="text-sm font-medium text-foreground">{co.name}</span>
                  <StatusBadge status={co.role} />
                </div>
              ))
            )}
          </div>
        </TabsContent>

        {/* Activity Tab */}
        <TabsContent value="activity" className="mt-6">
          <div className="bg-card border border-border rounded-xl p-6">
            {activity.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-4">No activity recorded</p>
            ) : (
              <ol className="space-y-4">
                {activity.map((ev, idx) => (
                  <li key={ev.id} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-2 h-2 rounded-full mt-2 shrink-0 ${
                          idx === 0 ? "bg-[#FF8401]" : "bg-muted-foreground/30"
                        }`}
                      />
                      {idx < activity.length - 1 && (
                        <div className="w-px flex-1 bg-border mt-1" />
                      )}
                    </div>
                    <div className="pb-4">
                      <p className="text-sm font-medium text-foreground">{ev.description}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {ev.actor && `${ev.actor} · `}
                        {new Date(ev.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
