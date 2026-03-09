"use client";

import { useState } from "react";
import { Loader2, Mail, CheckCircle2 } from "lucide-react";
import { api } from "@/src/lib/api-client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";

interface InviteToCrewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  crewId: string;
  crewName: string;
  onSuccess: () => void;
}

export function InviteToCrewDialog({
  open,
  onOpenChange,
  crewId,
  crewName,
  onSuccess,
}: InviteToCrewDialogProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [invitedEmail, setInvitedEmail] = useState("");

  const handleClose = (val: boolean) => {
    if (!val) {
      setName("");
      setEmail("");
      setError(null);
      setSuccess(false);
    }
    onOpenChange(val);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.post(`/api/crews/${crewId}/invite`, { email, name });
      setInvitedEmail(email);
      setSuccess(true);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send invitation");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" />
            Invite to {crewName}
          </DialogTitle>
        </DialogHeader>

        {success ? (
          <div className="py-6 text-center space-y-3">
            <div className="flex justify-center">
              <CheckCircle2 className="h-12 w-12 text-green-600" />
            </div>
            <div>
              <p className="font-semibold text-foreground">Invitation sent!</p>
              <p className="text-sm text-muted-foreground mt-1">
                An email has been sent to <strong>{invitedEmail}</strong> with setup instructions.
                They will automatically join <strong>{crewName}</strong> upon accepting.
              </p>
            </div>
            <button
              onClick={() => handleClose(false)}
              className="mt-2 px-4 py-2 text-sm font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <p className="text-sm text-muted-foreground">
              This person will be invited as a <strong>Field Crew</strong> member with <strong>Mobile</strong> access
              and will automatically join <strong>{crewName}</strong> when they accept.
            </p>

            <div className="space-y-1.5">
              <Label htmlFor="crew-inv-name">Full Name</Label>
              <Input
                id="crew-inv-name"
                placeholder="Jane Smith"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="crew-inv-email">Email Address</Label>
              <Input
                id="crew-inv-email"
                type="email"
                placeholder="jane@company.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {error && (
              <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleClose(false)}
                className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground border border-border rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {loading ? "Sending..." : "Send Invite"}
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
