"use client";

import { useState, useRef, useCallback } from "react";
import { Upload, X, FileText, Loader2, CheckCircle2, AlertCircle, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/src/components/ui/dialog";
import { Button } from "@/src/components/ui/button";
import { Progress } from "@/src/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { api } from "@/src/lib/api-client";
import {
  ResearchDocumentType,
  RESEARCH_DOC_TYPE_LABELS,
  type ResearchDocumentTypeValue,
} from "@/src/enums/research-doc-type";

const CONCURRENCY_LIMIT = 3;

interface PendingFile {
  id: string;
  file: File;
  docType: ResearchDocumentTypeValue;
  status: "pending" | "uploading" | "done" | "error";
  error?: string;
}

interface DocumentUploadDialogProps {
  orderId: string;
  onUploaded: () => void;
}

let fileIdCounter = 0;
function nextFileId(): string {
  return `upload-${Date.now()}-${++fileIdCounter}`;
}

async function runWithConcurrency<T>(
  tasks: (() => Promise<T>)[],
  limit: number,
): Promise<PromiseSettledResult<T>[]> {
  const results: PromiseSettledResult<T>[] = new Array(tasks.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < tasks.length) {
      const idx = nextIndex++;
      try {
        const value = await tasks[idx]!();
        results[idx] = { status: "fulfilled", value };
      } catch (reason) {
        results[idx] = { status: "rejected", reason };
      }
    }
  }

  const workers = Array.from(
    { length: Math.min(limit, tasks.length) },
    () => worker(),
  );
  await Promise.all(workers);

  return results;
}

export function DocumentUploadDialog({ orderId, onUploaded }: DocumentUploadDialogProps) {
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<PendingFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef(false);

  function handleFilesSelected(fileList: FileList | null) {
    if (!fileList) return;
    const newFiles: PendingFile[] = Array.from(fileList).map((f) => ({
      id: nextFileId(),
      file: f,
      docType: ResearchDocumentType.OTHER as ResearchDocumentTypeValue,
      status: "pending" as const,
    }));
    setFiles((prev) => [...prev, ...newFiles]);
  }

  function removeFile(id: string) {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }

  function updateDocType(id: string, docType: ResearchDocumentTypeValue) {
    setFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, docType } : f)),
    );
  }

  const uploadSingleFile = useCallback(
    async (pf: PendingFile) => {
      if (abortRef.current) return;

      setFiles((prev) =>
        prev.map((f) => (f.id === pf.id ? { ...f, status: "uploading" as const } : f)),
      );

      try {
        const urlRes = await api.post<{
          uploadUrl: string;
          s3Key: string;
          expiresIn: number;
        }>(`/api/orders/${orderId}/documents/upload-url`, {
          filename: pf.file.name,
          contentType: pf.file.type || "application/octet-stream",
          fileSize: pf.file.size,
          researchDocType: pf.docType,
        });

        const s3Response = await fetch(urlRes.data.uploadUrl, {
          method: "PUT",
          body: pf.file,
          headers: { "Content-Type": pf.file.type || "application/octet-stream" },
        });

        if (!s3Response.ok) {
          throw new Error(`S3 upload failed with status ${s3Response.status}`);
        }

        await api.post(`/api/orders/${orderId}/documents`, {
          s3Key: urlRes.data.s3Key,
          filename: pf.file.name,
          contentType: pf.file.type || "application/octet-stream",
          fileSize: pf.file.size,
          researchDocType: pf.docType,
        });

        setFiles((prev) =>
          prev.map((f) => (f.id === pf.id ? { ...f, status: "done" as const, error: undefined } : f)),
        );
      } catch (err) {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === pf.id
              ? { ...f, status: "error" as const, error: err instanceof Error ? err.message : "Upload failed" }
              : f,
          ),
        );
        throw err;
      }
    },
    [orderId],
  );

  async function handleUpload() {
    abortRef.current = false;
    setUploading(true);

    const pending = files.filter((f) => f.status !== "done");
    const tasks = pending.map((pf) => () => uploadSingleFile(pf));

    const results = await runWithConcurrency(tasks, CONCURRENCY_LIMIT);

    const successCount = results.filter((r) => r.status === "fulfilled").length;
    const failCount = results.filter((r) => r.status === "rejected").length;

    setUploading(false);

    if (successCount > 0) {
      onUploaded();
    }

    if (failCount === 0 && successCount > 0) {
      toast.success(`${successCount} document${successCount > 1 ? "s" : ""} uploaded`);
      setFiles([]);
      setOpen(false);
    } else if (failCount > 0 && successCount > 0) {
      toast.warning(`${successCount} uploaded, ${failCount} failed — retry the failed files`);
    } else if (failCount > 0 && successCount === 0) {
      toast.error("All uploads failed — please check your connection and try again");
    }
  }

  function handleRetryFailed() {
    setFiles((prev) =>
      prev
        .filter((f) => f.status !== "done")
        .map((f) => (f.status === "error" ? { ...f, status: "pending" as const, error: undefined } : f)),
    );
  }

  const pendingCount = files.filter((f) => f.status === "pending" || f.status === "error").length;
  const doneCount = files.filter((f) => f.status === "done").length;
  const errorCount = files.filter((f) => f.status === "error").length;
  const activeCount = files.filter((f) => f.status === "uploading").length;
  const totalActionable = files.filter((f) => f.status !== "done").length;

  const batchProgress = files.length > 0
    ? Math.round((doneCount / files.length) * 100)
    : 0;

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!uploading) { setOpen(v); if (!v) { setFiles([]); abortRef.current = true; } } }}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5 text-xs">
          <Upload className="h-3.5 w-3.5" />
          Upload Documents
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Upload Research Documents</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {!uploading && (
            <div
              className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
              onClick={() => inputRef.current?.click()}
            >
              <FileText className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Click to select files or drag and drop</p>
              <p className="text-xs text-muted-foreground mt-1">PDF, JPEG, PNG, TIFF, WebP, DOC, DOCX · Max 25 MB each</p>
              <input
                ref={inputRef}
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.tiff,.tif,.webp,.doc,.docx"
                className="hidden"
                onChange={(e) => { handleFilesSelected(e.target.files); e.currentTarget.value = ""; }}
              />
            </div>
          )}

          {uploading && files.length > 1 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {activeCount > 0 && `${activeCount} uploading`}
                  {activeCount > 0 && doneCount > 0 && " · "}
                  {doneCount > 0 && `${doneCount}/${files.length} complete`}
                </span>
                <span>{batchProgress}%</span>
              </div>
              <Progress value={batchProgress} className="h-1.5" />
            </div>
          )}

          {files.length > 0 && (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {files.map((pf) => (
                <div
                  key={pf.id}
                  className={`flex items-center gap-2 p-2 rounded-lg border transition-colors ${
                    pf.status === "done"
                      ? "border-green-200 bg-green-50/50 dark:border-green-900/50 dark:bg-green-950/20"
                      : pf.status === "error"
                        ? "border-destructive/30 bg-destructive/5"
                        : "border-border bg-muted/30"
                  }`}
                >
                  <div className="flex-1 min-w-0 space-y-1">
                    <p className="text-xs font-medium truncate">{pf.file.name}</p>
                    {pf.status === "error" && pf.error && (
                      <p className="text-[10px] text-destructive truncate">{pf.error}</p>
                    )}
                    <Select
                      value={pf.docType}
                      onValueChange={(v) => updateDocType(pf.id, v as ResearchDocumentTypeValue)}
                      disabled={pf.status === "uploading" || pf.status === "done"}
                    >
                      <SelectTrigger className="h-7 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(RESEARCH_DOC_TYPE_LABELS).map(([val, label]) => (
                          <SelectItem key={val} value={val} className="text-xs">
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="shrink-0 flex items-center gap-1">
                    {pf.status === "uploading" && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
                    {pf.status === "done" && <CheckCircle2 className="h-4 w-4 text-green-600" />}
                    {pf.status === "error" && <AlertCircle className="h-4 w-4 text-destructive" />}
                    {pf.status === "pending" && !uploading && (
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeFile(pf.id)}>
                        <X className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <div className="text-xs text-muted-foreground">
              {files.length > 0 && !uploading && (
                <span>{files.length} file{files.length !== 1 ? "s" : ""} selected</span>
              )}
            </div>
            <div className="flex gap-2">
              {errorCount > 0 && !uploading && (
                <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={handleRetryFailed}>
                  <RotateCcw className="h-3 w-3" />
                  Retry {errorCount} Failed
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => { setFiles([]); setOpen(false); }} disabled={uploading}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => void handleUpload()}
                disabled={uploading || files.length === 0 || totalActionable === 0}
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                    Uploading {activeCount}/{totalActionable}
                  </>
                ) : (
                  `Upload ${pendingCount} File${pendingCount !== 1 ? "s" : ""}`
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
