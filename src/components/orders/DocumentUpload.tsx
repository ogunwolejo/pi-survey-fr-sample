"use client";

import { useCallback, useRef, useState } from "react";
import {
  Upload,
  FileText,
  Image,
  File,
  Trash2,
  Download,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Tag,
  X,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Progress } from "@/src/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { api } from "@/src/lib/api-client";
import {
  ResearchDocumentType,
  RESEARCH_DOC_TYPE_LABELS,
  type ResearchDocumentTypeValue,
} from "@/src/enums/research-doc-type";

const ALLOWED_TYPES: Record<string, string> = {
  "application/pdf": "PDF",
  "image/jpeg": "JPEG",
  "image/jpg": "JPEG",
  "image/png": "PNG",
  "image/tiff": "TIFF",
  "application/msword": "DOC",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
  "application/vnd.ms-excel": "XLS",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "XLSX",
  "text/plain": "TXT",
};

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileIcon(contentType: string) {
  if (contentType.startsWith("image/")) return <Image className="h-4 w-4" />;
  if (contentType === "application/pdf") return <FileText className="h-4 w-4 text-red-500" />;
  return <File className="h-4 w-4" />;
}

export interface UploadedDocument {
  id: string;
  filename: string;
  displayName?: string | null;
  researchDocType?: ResearchDocumentTypeValue | null;
  documentType: string;
  fileSize: number;
  uploadedAt: string;
  uploadedByUser?: { name: string; email: string } | null;
}

interface StagedFile {
  file: File;
  docType: ResearchDocumentTypeValue;
}

interface UploadingFile {
  file: File;
  docType: ResearchDocumentTypeValue;
  progress: number;
  status: "uploading" | "done" | "error";
  error?: string;
  documentId?: string;
}

interface DocumentUploadProps {
  entityType: "order" | "job";
  entityId: string;
  existingDocuments?: UploadedDocument[];
  onDocumentAdded?: (doc: UploadedDocument) => void;
  onDocumentDeleted?: (documentId: string) => void;
  documentType?: string;
  disabled?: boolean;
}

export function DocumentUpload({
  entityType,
  entityId,
  existingDocuments = [],
  onDocumentAdded,
  onDocumentDeleted,
  documentType = "general",
  disabled = false,
}: DocumentUploadProps) {
  const [stagedFiles, setStagedFiles] = useState<StagedFile[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleStageFiles = useCallback(
    (files: FileList | File[]) => {
      const fileArray = Array.from(files);
      const newStaged: StagedFile[] = fileArray.map((f) => ({
        file: f,
        docType: ResearchDocumentType.OTHER as ResearchDocumentTypeValue,
      }));
      setStagedFiles((prev) => [...prev, ...newStaged]);
    },
    []
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      handleStageFiles(e.dataTransfer.files);
    },
    [handleStageFiles]
  );

  const updateStagedDocType = useCallback((index: number, docType: ResearchDocumentTypeValue) => {
    setStagedFiles((prev) =>
      prev.map((f, i) => (i === index ? { ...f, docType } : f))
    );
  }, []);

  const removeStagedFile = useCallback((index: number) => {
    setStagedFiles((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const uploadAll = useCallback(async () => {
    if (stagedFiles.length === 0) return;

    const toUpload = stagedFiles.map((sf) => ({
      file: sf.file,
      docType: sf.docType,
      progress: 0,
      status: "uploading" as const,
    }));

    setStagedFiles([]);
    setUploadingFiles((prev) => [...prev, ...toUpload]);

    const startIdx = uploadingFiles.length;

    for (let i = 0; i < toUpload.length; i++) {
      const entry = toUpload[i]!;
      const globalIdx = startIdx + i;

      if (!ALLOWED_TYPES[entry.file.type]) {
        setUploadingFiles((prev) =>
          prev.map((f, idx) =>
            idx === globalIdx
              ? { ...f, status: "error" as const, error: "File type not allowed. Allowed: PDF, images, Word, Excel." }
              : f
          )
        );
        continue;
      }
      if (entry.file.size > MAX_FILE_SIZE) {
        setUploadingFiles((prev) =>
          prev.map((f, idx) =>
            idx === globalIdx ? { ...f, status: "error" as const, error: "File exceeds 100 MB limit." } : f
          )
        );
        continue;
      }

      try {
        const uploadRes = await api.post<{
          uploadUrl: string;
          documentId: string;
          s3Key: string;
        }>("/api/files/upload", {
          entityType,
          entityId,
          documentType,
          filename: entry.file.name,
          contentType: entry.file.type,
          fileSize: entry.file.size,
          researchDocType: entry.docType,
        });

        const { uploadUrl, documentId } = uploadRes.data;

        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();

          xhr.upload.addEventListener("progress", (e) => {
            if (e.lengthComputable) {
              setUploadingFiles((prev) =>
                prev.map((f, idx) =>
                  idx === globalIdx
                    ? { ...f, progress: Math.round((e.loaded / e.total) * 100), documentId }
                    : f
                )
              );
            }
          });

          xhr.addEventListener("load", () => {
            if (xhr.status >= 200 && xhr.status < 300) resolve();
            else reject(new Error(`S3 upload failed: ${xhr.status}`));
          });

          xhr.addEventListener("error", () => reject(new Error("Upload failed")));

          xhr.open("PUT", uploadUrl);
          xhr.setRequestHeader("Content-Type", entry.file.type);
          xhr.send(entry.file);
        });

        setUploadingFiles((prev) =>
          prev.map((f, idx) =>
            idx === globalIdx ? { ...f, status: "done" as const, progress: 100, documentId } : f
          )
        );

        onDocumentAdded?.({
          id: documentId,
          filename: entry.file.name,
          researchDocType: entry.docType,
          documentType,
          fileSize: entry.file.size,
          uploadedAt: new Date().toISOString(),
        });
      } catch (err) {
        setUploadingFiles((prev) =>
          prev.map((f, idx) =>
            idx === globalIdx
              ? { ...f, status: "error" as const, error: err instanceof Error ? err.message : "Upload failed" }
              : f
          )
        );
      }
    }
  }, [stagedFiles, uploadingFiles.length, entityType, entityId, documentType, onDocumentAdded]);

  const handleDownload = async (documentId: string, filename: string) => {
    try {
      const res = await api.get<{ downloadUrl: string }>(`/api/files/${documentId}/download`);
      const link = document.createElement("a");
      link.href = res.data.downloadUrl;
      link.download = filename;
      link.click();
    } catch {
      // fail silently
    }
  };

  const handleDelete = async (documentId: string) => {
    setDeletingId(documentId);
    try {
      await api.delete(`/api/files/${documentId}`);
      onDocumentDeleted?.(documentId);
    } finally {
      setDeletingId(null);
    }
  };

  const dismissUpload = (index: number) => {
    setUploadingFiles((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      {!disabled && (
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`
          relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed
          px-6 py-10 cursor-pointer transition-all duration-200
          ${isDragOver
            ? "border-primary bg-primary/5 scale-[1.01]"
            : "border-border bg-muted/30 hover:border-primary/50 hover:bg-muted/50"
          }
        `}
      >
        <div className={`rounded-full p-3 transition-colors ${isDragOver ? "bg-primary/10" : "bg-muted"}`}>
          <Upload className={`h-6 w-6 ${isDragOver ? "text-primary" : "text-muted-foreground"}`} />
        </div>
        <div className="text-center">
          <p className="text-sm font-medium text-foreground">
            {isDragOver ? "Drop files here" : "Drag & drop files or click to browse"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            PDF, images, Word, Excel — up to 100 MB each
          </p>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={Object.keys(ALLOWED_TYPES).join(",")}
          className="hidden"
          onChange={(e) => {
            if (e.target.files) handleStageFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
      )}

      {/* Staged files (select category + upload) */}
      {stagedFiles.length > 0 && (
        <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-3">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Tag className="h-3 w-3" />
            Select a category for each file
          </p>
          {stagedFiles.map((sf, i) => (
            <div
              key={i}
              className="flex items-center gap-2 rounded-lg border border-border bg-card p-2.5"
            >
              <div className="shrink-0 text-muted-foreground">
                {getFileIcon(sf.file.type)}
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <p className="text-xs font-medium text-foreground truncate">
                  {sf.file.name}
                </p>
                <Select
                  value={sf.docType}
                  onValueChange={(v) => updateStagedDocType(i, v as ResearchDocumentTypeValue)}
                >
                  <SelectTrigger className="h-8 text-xs">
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
                <p className="text-[11px] text-muted-foreground">
                  {formatBytes(sf.file.size)}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                onClick={() => removeStagedFile(i)}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
          <div className="flex justify-end pt-1">
            <Button
              size="sm"
              onClick={() => void uploadAll()}
              disabled={stagedFiles.length === 0}
            >
              <Upload className="h-3.5 w-3.5 mr-1.5" />
              Upload {stagedFiles.length} File{stagedFiles.length !== 1 ? "s" : ""}
            </Button>
          </div>
        </div>
      )}

      {/* In-progress uploads */}
      {uploadingFiles.length > 0 && (
        <div className="space-y-2">
          {uploadingFiles.map((item, i) => (
            <div
              key={i}
              className="flex items-start gap-3 rounded-lg border border-border bg-card p-3"
            >
              <div className="mt-0.5 shrink-0 text-muted-foreground">
                {getFileIcon(item.file.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-foreground truncate">
                    {item.file.name}
                  </p>
                  <span className="text-xs text-muted-foreground shrink-0">
                    {formatBytes(item.file.size)}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {RESEARCH_DOC_TYPE_LABELS[item.docType]}
                </p>

                {item.status === "uploading" && (
                  <div className="mt-1.5">
                    <Progress value={item.progress} className="h-1.5" />
                    <p className="mt-1 text-xs text-muted-foreground">{item.progress}%</p>
                  </div>
                )}
                {item.status === "done" && (
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-green-600">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Uploaded
                  </div>
                )}
                {item.status === "error" && (
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-destructive">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {item.error}
                  </div>
                )}
              </div>

              {(item.status === "done" || item.status === "error") && (
                <button
                  onClick={() => dismissUpload(i)}
                  className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Dismiss"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Existing documents */}
      {existingDocuments.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Uploaded Files
          </p>
          {existingDocuments.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 hover:bg-muted/40 transition-colors group"
            >
              <div className="shrink-0 text-muted-foreground">
                <FileText className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{doc.filename}</p>
                <p className="text-xs text-muted-foreground">
                  {doc.researchDocType
                    ? RESEARCH_DOC_TYPE_LABELS[doc.researchDocType]
                    : null}
                  {doc.researchDocType ? " · " : ""}
                  {formatBytes(doc.fileSize)} ·{" "}
                  {new Date(doc.uploadedAt).toLocaleDateString()}
                  {doc.uploadedByUser ? ` · ${doc.uploadedByUser.name}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => handleDownload(doc.id, doc.filename)}
                  title="Download"
                >
                  <Download className="h-3.5 w-3.5" />
                </Button>
                {!disabled && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive hover:text-destructive"
                    onClick={() => handleDelete(doc.id)}
                    disabled={deletingId === doc.id}
                    title="Delete"
                  >
                    {deletingId === doc.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {existingDocuments.length === 0 && uploadingFiles.filter((f) => f.status === "done").length === 0 && stagedFiles.length === 0 && (
        <p className="text-center text-sm text-muted-foreground py-2">No documents yet.</p>
      )}
    </div>
  );
}
