"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw, ArrowRight, AlertTriangle, Clock } from "lucide-react";
import { api } from "@/src/lib/api-client";
import { useSocket } from "@/src/hooks/useSocket";
import { Button } from "@/src/components/ui/button";
import { Badge } from "@/src/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/src/components/ui/table";
import { formatDistanceToNow } from "date-fns";

interface StakingRequest {
  id: string;
  jobId: string;
  requestedAt: string;
  status: "pending" | "in_progress" | "completed";
  urgency: "normal" | "high" | "critical";
  job: {
    id: string;
    jobNumber: string;
    propertyAddress: string;
    isAlta: boolean;
  };
  requestedBy: {
    name: string;
  };
  minutesPending: number;
  isEscalated: boolean;
}

interface StakingQueueData {
  requests: StakingRequest[];
  pendingCount: number;
  escalatedCount: number;
}

const URGENCY_STYLES: Record<string, string> = {
  critical: "border-red-300 text-red-600 bg-red-50",
  high: "border-yellow-300 text-yellow-600 bg-yellow-50",
  normal: "border-blue-300 text-blue-600 bg-blue-50",
};

export function StakingQueue() {
  const router = useRouter();
  const [data, setData] = useState<StakingQueueData | null>(null);
  const [loading, setLoading] = useState(true);
  const { joinRoom, on } = useSocket();

  const fetchData = useCallback(async () => {
    try {
      const res = await api.get<StakingQueueData>("/api/staking/queue");
      setData(res.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchData(); }, [fetchData]);

  useEffect(() => {
    joinRoom("staking:queue");
    const offNew = on("staking:new-request", () => void fetchData());
    const offComplete = on("staking:request-completed", () => void fetchData());
    return () => { offNew(); offComplete(); };
  }, [joinRoom, on, fetchData]);

  const handleRespond = (jobId: string) => {
    router.push(`/jobs/${jobId}?tab=documents`);
  };

  return (
    <div className="space-y-4">
      {/* Header stats */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-semibold">{data?.pendingCount ?? 0}</span>
          <span className="text-muted-foreground">pending requests</span>
        </div>
        {(data?.escalatedCount ?? 0) > 0 && (
          <div className="flex items-center gap-1.5 text-sm text-red-600 font-medium">
            <AlertTriangle className="h-3.5 w-3.5" />
            {data!.escalatedCount} escalated
          </div>
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={() => void fetchData()}
          disabled={loading}
          className="ml-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : !data || data.requests.length === 0 ? (
        <div className="text-center py-16 border border-dashed rounded-lg">
          <p className="text-sm text-muted-foreground">No pending staking requests</p>
        </div>
      ) : (
        <div className="rounded-lg border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Job</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Requested By</TableHead>
                <TableHead>Pending</TableHead>
                <TableHead>Urgency</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.requests.map((req) => (
                <TableRow
                  key={req.id}
                  className={req.isEscalated ? "bg-red-50/40" : undefined}
                >
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      {req.job.jobNumber}
                      {req.job.isAlta && (
                        <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 border-purple-300 text-purple-700">
                          ALTA
                        </Badge>
                      )}
                      {req.isEscalated && (
                        <AlertTriangle className="h-3.5 w-3.5 text-red-500" />
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-48 truncate">
                    {req.job.propertyAddress}
                  </TableCell>
                  <TableCell className="text-sm">{req.requestedBy.name}</TableCell>
                  <TableCell className="text-sm">
                    <span className={`flex items-center gap-1 ${req.isEscalated ? "text-red-600 font-semibold" : "text-muted-foreground"}`}>
                      <Clock className="h-3 w-3" />
                      {formatDistanceToNow(new Date(req.requestedAt), { addSuffix: false })}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={URGENCY_STYLES[req.urgency] ?? ""}>
                      {req.urgency}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleRespond(req.jobId)}
                      className="gap-1"
                    >
                      Respond
                      <ArrowRight className="h-3 w-3" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
