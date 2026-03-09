"use client";

import { useState } from "react";
import { Users, Send, Check } from "lucide-react";
import { api, ApiClientError } from "@/src/lib/api-client";
import { Button } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Label } from "@/src/components/ui/label";
import { Textarea } from "@/src/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
  DialogDescription,
} from "@/src/components/ui/dialog";
import { Badge } from "@/src/components/ui/badge";

interface CrossTeamQuoteRequestProps {
  quoteId: string;
  crossTeamRequested?: boolean;
  onRequested: () => void;
}

const TEAMS = [
  { id: "residential", label: "Residential Team", description: "Standard boundary surveys" },
  { id: "commercial", label: "Commercial/Public Team", description: "ALTA, topographic, complex surveys" },
];

export function CrossTeamQuoteRequest({ quoteId, crossTeamRequested, onRequested }: CrossTeamQuoteRequestProps) {
  const [open, setOpen] = useState(false);
  const [selectedTeams, setSelectedTeams] = useState<string[]>(["residential", "commercial"]);
  const [notes, setNotes] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleTeam = (teamId: string) => {
    setSelectedTeams((prev) =>
      prev.includes(teamId)
        ? prev.filter((t) => t !== teamId)
        : [...prev, teamId]
    );
  };

  const handleRequest = async () => {
    if (selectedTeams.length === 0) {
      setError("Please select at least one team");
      return;
    }
    setSending(true);
    setError(null);
    try {
      await api.post(`/api/quotes/${quoteId}/cross-team-request`, {
        teams: selectedTeams,
        notes: notes.trim() || undefined,
      });
      setOpen(false);
      setNotes("");
      onRequested();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to send request");
    } finally {
      setSending(false);
    }
  };

  if (crossTeamRequested) {
    return (
      <Badge variant="secondary" className="gap-1.5">
        <Check className="h-3 w-3" />
        Cross-Team Quote Requested
      </Badge>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Users className="h-3.5 w-3.5 mr-1.5" />
          Request Cross-Team Quote
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Request Cross-Team Quote</DialogTitle>
          <DialogDescription>
            Request quotes from multiple teams for comparison. Each selected team will be notified and can submit their own quote.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-3">
            <Label className="text-sm font-medium">Select Teams</Label>
            {TEAMS.map((team) => (
              <div
                key={team.id}
                className="flex items-start space-x-3 p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors"
              >
                <Checkbox
                  id={`team-${team.id}`}
                  checked={selectedTeams.includes(team.id)}
                  onCheckedChange={() => toggleTeam(team.id)}
                />
                <div className="flex-1 space-y-0.5">
                  <Label
                    htmlFor={`team-${team.id}`}
                    className="text-sm font-medium cursor-pointer"
                  >
                    {team.label}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {team.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <Label htmlFor="cross-team-notes">Additional Notes (optional)</Label>
            <Textarea
              id="cross-team-notes"
              placeholder="Any specific requirements or context for the teams…"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={sending}>
              Cancel
            </Button>
          </DialogClose>
          <Button
            onClick={handleRequest}
            disabled={sending || selectedTeams.length === 0}
          >
            {sending ? (
              "Sending…"
            ) : (
              <>
                <Send className="h-3.5 w-3.5 mr-1.5" />
                Send Request
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
