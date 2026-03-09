"use client";

import { useEffect, useState, useCallback } from "react";
import { Download, Eye, Trash2, Loader2, FileText, Play, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/src/lib/api-client";
import { useSocket } from "@/src/hooks/useSocket";
import { Button } from "@/src/components/ui/button";
import { Progress } from "@/src/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/src/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { OrderStatus } from "@/src/enums/order-status";
import {
  RESEARCH_DOC_TYPE_LABELS,
  type ResearchDocumentTypeValue,
} from "@/src/enums/research-doc-type";
import { DocumentUploadDialog } from "./DocumentUploadDialog";
import { EscalateMissingDocsDialog } from "./EscalateMissingDocsDialog";

interface DocumentRow {
  id: string;
  filename: string;
  displayName?: string | null;
  researchDocType: ResearchDocumentTypeValue | null;
  fileSize: number;
  mimeType: string | null;
  uploadedBy: string | null;
  uploadedByUser: { id: string; name: string } | null;
  uploadedAt: string;
}

interface Completeness {
  total: number;
  uploaded: number;
  missing: string[];
}

interface DocumentsTabProps {
  orderId: string;
  orderStatus: string;
  userRole: string;
  onStatusChange?: () => void;
}

const WRITE_ROLES = new Set(["pls_reviewer", "super_admin", "admin", "office_manager"]);

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1_048_576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
}

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function DocumentsTab({ orderId, orderStatus, userRole, onStatusChange }: DocumentsTabProps) {
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [completeness, setCompleteness] = useState<Completeness | null>(null);
  const [loading, setLoading] = useState(true);
  const [startingResearch, setStartingResearch] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{
    url: string;
    mimeType: string | null;
    filename: string;
  } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const { joinRoom, on } = useSocket();
  const canWrite = WRITE_ROLES.has(userRole);
  const isResearchQueued = orderStatus === OrderStatus.RESEARCH_QUEUED;
  const isResearchActive = orderStatus === OrderStatus.RESEARCH_IN_PROGRESS;
  const canModifyDocuments = canWrite && isResearchActive;

  const fetchDocuments = useCallback(async () => {
    try {
      const res = await api.get<{ documents: DocumentRow[]; completeness: Completeness }>(
        `/api/orders/${orderId}/documents`,
      );
      setDocuments(res.data.documents);
      setCompleteness(res.data.completeness);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load documents");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void fetchDocuments();
  }, [fetchDocuments]);

  useEffect(() => {
    joinRoom(`order:${orderId}`);
    const offNew = on("order:document:new", () => void fetchDocuments());
    const offDeleted = on("order:document:deleted", () => void fetchDocuments());
    const offUpdated = on("order:document:updated", () => void fetchDocuments());
    return () => {
      offNew();
      offDeleted();
      offUpdated();
    };
  }, [orderId, joinRoom, on, fetchDocuments]);

  async function handleDownload(docId: string) {
    try {
      const res = await api.get<{ downloadUrl: string; filename: string }>(
        `/api/orders/${orderId}/documents/${docId}/download-url`,
      );
      window.open(res.data.downloadUrl, "_blank");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to get download URL");
    }
  }

  async function handlePreview(docId: string, filename: string) {
    setPreviewLoading(true);
    try {
      const res = await api.get<{ previewUrl: string; mimeType: string | null }>(
        `/api/orders/${orderId}/documents/${docId}/preview-url`,
      );
      setPreview({ url: res.data.previewUrl, mimeType: res.data.mimeType, filename });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to get preview URL");
    } finally {
      setPreviewLoading(false);
    }
  }

  async function handleUpdateDocType(docId: string, newType: ResearchDocumentTypeValue) {
    try {
      await api.patch(`/api/orders/${orderId}/documents/${docId}/type`, {
        researchDocType: newType,
      });
      setDocuments((prev) =>
        prev.map((d) => (d.id === docId ? { ...d, researchDocType: newType } : d)),
      );
      void fetchDocuments();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update document type");
    }
  }

  async function handleDelete(docId: string) {
    setDeletingId(docId);
    try {
      await api.delete(`/api/orders/${orderId}/documents/${docId}`);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      toast.success("Document deleted");
      void fetchDocuments();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete document");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleStartResearch() {
    setStartingResearch(true);
    try {
      await api.post(`/api/orders/${orderId}/start-research`);
      toast.success("Research started");
      onStatusChange?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to start research");
    } finally {
      setStartingResearch(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-12 rounded-lg bg-muted animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Completeness Tracker */}
      {completeness && (
        <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">
              {completeness.uploaded} / {completeness.total} required types covered
            </span>
            <span className="text-xs text-muted-foreground">
              {Math.round((completeness.uploaded / completeness.total) * 100)}%
            </span>
          </div>
          <Progress value={(completeness.uploaded / completeness.total) * 100} className="h-2" />
          {completeness.missing.length > 0 && (
            <details className="text-xs text-muted-foreground">
              <summary className="cursor-pointer hover:text-foreground transition-colors">
                {completeness.missing.length} missing
              </summary>
              <ul className="mt-1 space-y-0.5 pl-4">
                {completeness.missing.map((type) => (
                  <li key={type}>
                    {RESEARCH_DOC_TYPE_LABELS[type as ResearchDocumentTypeValue] ?? type}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}

      {/* Actions Bar */}
      <div className="flex items-center gap-2 flex-wrap">
        {canModifyDocuments && <DocumentUploadDialog orderId={orderId} onUploaded={() => void fetchDocuments()} />}
        {isResearchQueued && canWrite && (
          <Button
            size="sm"
            variant="default"
            className="gap-1.5 text-xs"
            disabled={startingResearch}
            onClick={() => void handleStartResearch()}
          >
            {startingResearch ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            Start Research
          </Button>
        )}
        {canModifyDocuments && completeness && completeness.missing.length > 0 && (
          <EscalateMissingDocsDialog orderId={orderId} missingDocTypes={completeness.missing} />
        )}
      </div>

      {/* Documents Table */}
      {documents.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <FileText className="h-8 w-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm">No research documents uploaded yet.</p>
        </div>
      ) : (
        <div className="border border-border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/40 border-b border-border">
                <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground">Document</th>
                <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground">Type</th>
                <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground hidden sm:table-cell">Size</th>
                <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground hidden md:table-cell">Uploaded By</th>
                <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground hidden lg:table-cell">Date</th>
                <th className="text-right px-3 py-2 text-xs font-semibold text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((doc) => (
                <tr key={doc.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                  <td className="px-3 py-2">
                    <span className="font-medium text-xs truncate max-w-[200px] block">
                      {doc.displayName || doc.filename}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">
                    {canModifyDocuments ? (
                      <Select
                        value={doc.researchDocType ?? ""}
                        onValueChange={(val) =>
                          void handleUpdateDocType(doc.id, val as ResearchDocumentTypeValue)
                        }
                      >
                        <SelectTrigger className="h-7 w-[140px] text-xs border-dashed">
                          <SelectValue placeholder="Select type">
                            {doc.researchDocType
                              ? RESEARCH_DOC_TYPE_LABELS[doc.researchDocType] ?? doc.researchDocType
                              : "Select type"}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(RESEARCH_DOC_TYPE_LABELS).map(([value, label]) => (
                            <SelectItem key={value} value={value} className="text-xs">
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      doc.researchDocType
                        ? RESEARCH_DOC_TYPE_LABELS[doc.researchDocType] ?? doc.researchDocType
                        : "—"
                    )}
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground hidden sm:table-cell">
                    {formatFileSize(doc.fileSize)}
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground hidden md:table-cell">
                    {doc.uploadedByUser?.name ?? "—"}
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground hidden lg:table-cell">
                    {formatDate(doc.uploadedAt)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        title="Preview"
                        disabled={previewLoading}
                        onClick={() => void handlePreview(doc.id, doc.displayName || doc.filename)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        title="Download"
                        onClick={() => void handleDownload(doc.id)}
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                      {canModifyDocuments && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive hover:text-destructive"
                              title="Delete"
                              disabled={deletingId === doc.id}
                            >
                              {deletingId === doc.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="h-3.5 w-3.5" />
                              )}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Document</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete &quot;{doc.displayName || doc.filename}&quot;? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() => void handleDelete(doc.id)}
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Preview Modal */}
      <Dialog open={!!preview} onOpenChange={(open) => { if (!open) setPreview(null); }}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 gap-0">
          <DialogHeader className="px-6 py-4 border-b border-border shrink-0">
            <div className="flex items-center justify-between pr-8">
              <DialogTitle className="text-sm font-medium truncate">
                {preview?.filename}
              </DialogTitle>
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1.5 shrink-0"
                onClick={() => {
                  if (preview) window.open(preview.url, "_blank");
                }}
              >
                <Download className="h-3 w-3" />
                Download
              </Button>
            </div>
          </DialogHeader>
          <div className="flex-1 overflow-auto min-h-0 bg-muted/30">
            {preview && <PreviewContent url={preview.url} mimeType={preview.mimeType} filename={preview.filename} />}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PreviewContent({ url, mimeType, filename }: { url: string; mimeType: string | null; filename: string }) {
  const isImage = mimeType?.startsWith("image/");
  const isPdf = mimeType === "application/pdf";

  if (isImage) {
    return (
      <div className="flex items-center justify-center p-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={filename} className="max-w-full max-h-[70vh] object-contain rounded" />
      </div>
    );
  }

  if (isPdf) {
    return (
      <iframe src={url} title={filename} className="w-full h-[70vh] border-0" />
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <FileText className="h-12 w-12 text-muted-foreground/40 mb-3" />
      <p className="text-sm font-medium text-foreground mb-1">Preview not available</p>
      <p className="text-xs text-muted-foreground mb-4">
        This file type ({mimeType ?? "unknown"}) cannot be previewed in the browser.
      </p>
      <Button variant="outline" size="sm" className="gap-1.5" onClick={() => window.open(url, "_blank")}>
        <Download className="h-3.5 w-3.5" />
        Download to view
      </Button>
    </div>
  );
}
