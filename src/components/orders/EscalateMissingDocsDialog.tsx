"use client";

import { useState } from "react";
import { AlertCircle, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/src/components/ui/dialog";
import { Button } from "@/src/components/ui/button";
import { Textarea } from "@/src/components/ui/textarea";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Label } from "@/src/components/ui/label";
import { api } from "@/src/lib/api-client";
import {
  RESEARCH_DOC_TYPE_LABELS,
  type ResearchDocumentTypeValue,
} from "@/src/enums/research-doc-type";

interface EscalateMissingDocsDialogProps {
  orderId: string;
  missingDocTypes: string[];
}

export function EscalateMissingDocsDialog({ orderId, missingDocTypes }: EscalateMissingDocsDialogProps) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set(missingDocTypes));
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);

  function toggleType(type: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(type)) {
        next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  }

  async function handleSend() {
    if (selected.size === 0) return;
    setSending(true);
    try {
      const res = await api.post<{ emailsSent: number; recipients: string[] }>(
        `/api/orders/${orderId}/escalate-missing-docs`,
        {
          missingDocTypes: Array.from(selected),
          note: note.trim() || undefined,
        },
      );
      toast.success(`Escalation sent to ${res.data.emailsSent} office manager${res.data.emailsSent !== 1 ? "s" : ""}`);
      setOpen(false);
      setNote("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send escalation");
    } finally {
      setSending(false);
    }
  }

  if (missingDocTypes.length === 0) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-1.5 text-xs text-amber-700 border-amber-200 hover:bg-amber-50">
          <AlertCircle className="h-3.5 w-3.5" />
          Escalate Missing Documents
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Escalate Missing Documents
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <p className="text-sm text-muted-foreground">
            Select the missing document types to include in the escalation email to office managers.
          </p>

          <div className="space-y-2 max-h-48 overflow-y-auto">
            {missingDocTypes.map((type) => (
              <div key={type} className="flex items-center gap-2">
                <Checkbox
                  id={`esc-${type}`}
                  checked={selected.has(type)}
                  onCheckedChange={() => toggleType(type)}
                />
                <Label htmlFor={`esc-${type}`} className="text-sm cursor-pointer">
                  {RESEARCH_DOC_TYPE_LABELS[type as ResearchDocumentTypeValue] ?? type}
                </Label>
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Note (optional)</Label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Additional context for the office manager..."
              rows={3}
              className="text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)} disabled={sending}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => void handleSend()}
              disabled={sending || selected.size === 0}
            >
              {sending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  Sending...
                </>
              ) : (
                `Send Escalation (${selected.size} doc${selected.size !== 1 ? "s" : ""})`
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
