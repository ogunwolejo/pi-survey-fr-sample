"use client";

import { useState, useRef } from "react";
import {
  Upload,
  Download,
  File,
  Image,
  FileText,
  Archive,
  Loader2,
  Eye,
  FolderOpen,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { api } from "@/src/lib/api-client";
import { Button } from "@/src/components/ui/button";
import { Badge } from "@/src/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";

const FILE_CATEGORIES = {
  field_data: "Field Data",
  field_sketch: "Field Sketch",
  legal_document: "Legal Document",
  cad_draft: "CAD Draft",
  signed_survey: "Signed Survey",
  staking_points: "Staking Points",
  other: "Other",
} as const;

type FileCategoryKey = keyof typeof FILE_CATEGORIES;

interface FileItem {
  id: string;
  filename: string;
  mimeType: string | null;
  fileCategory: FileCategoryKey | null;
  fileSize: string;
  uploadedAt: string;
  downloadUrl?: string;
  uploadedByUser: { id: string; name: string } | null;
}

interface FileManagementSectionProps {
  jobId: string;
  files: FileItem[];
  onFilesChange?: () => void;
}

function getFileIcon(mimeType: string | null) {
  if (!mimeType) return File;
  if (mimeType.startsWith("image/")) return Image;
  if (mimeType === "application/pdf") return FileText;
  if (mimeType === "application/zip") return Archive;
  return File;
}

function formatFileSize(bytes: string): string {
  const n = parseInt(bytes, 10);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function isPreviewable(mimeType: string | null): boolean {
  if (!mimeType) return false;
  return mimeType.startsWith("image/") || mimeType === "application/pdf";
}

export function FileManagementSection({ jobId, files, onFilesChange }: FileManagementSectionProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadCategory, setUploadCategory] = useState<FileCategoryKey>("other");
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [bulkDownloading, setBulkDownloading] = useState(false);
  const [isOpen, setIsOpen] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const groupedFiles = Object.keys(FILE_CATEGORIES).reduce<Record<string, FileItem[]>>(
    (acc, cat) => {
      acc[cat] = files.filter((f) => f.fileCategory === cat);
      return acc;
    },
    {}
  );

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadError(null);

    try {
      const urlRes = await api.post<{ uploadUrl: string; documentId: string }>(
        `/api/jobs/${jobId}/files/upload-url`,
        {
          filename: file.name,
          mimeType: file.type || "application/octet-stream",
          fileSize: file.size,
          fileCategory: uploadCategory,
        }
      );

      await fetch(urlRes.data.uploadUrl, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type || "application/octet-stream" },
      });

      await api.post(`/api/jobs/${jobId}/files/${urlRes.data.documentId}/confirm`, {});
      onFilesChange?.();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleBulkDownload = async () => {
    if (selectedIds.size === 0) return;
    setBulkDownloading(true);
    try {
      const response = await fetch(`/api/jobs/${jobId}/files/download`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("pi_auth_token")}`,
        },
        body: JSON.stringify({ fileIds: [...selectedIds] }),
      });
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `job-files.zip`;
      a.click();
      URL.revokeObjectURL(url);
      setSelectedIds(new Set());
    } catch {
      setUploadError("Bulk download failed");
    } finally {
      setBulkDownloading(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div>
      <div className="border border-border rounded-lg overflow-hidden">
        <button
          type="button"
          className="flex items-center justify-between w-full px-4 py-3 bg-card cursor-pointer hover:bg-muted/50 transition-colors text-left"
          onClick={() => setIsOpen((o) => !o)}
        >
          <div className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-muted-foreground" />
            <h3 className="font-semibold text-sm">Files</h3>
            <Badge variant="secondary" className="text-xs">{files.length}</Badge>
          </div>
          {isOpen ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
        </button>

        {isOpen && (
          <div className="p-4 space-y-4 bg-background">
            {/* Upload controls */}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <Select value={uploadCategory} onValueChange={(v) => setUploadCategory(v as FileCategoryKey)}>
                  <SelectTrigger className="w-[180px] h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(FILE_CATEGORIES).map(([value, label]) => (
                      <SelectItem key={value} value={value} className="text-xs">{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  size="sm"
                  className="h-8 text-xs"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploading ? (
                    <><Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />Uploading…</>
                  ) : (
                    <><Upload className="h-3.5 w-3.5 mr-1.5" />Upload File</>
                  )}
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={handleUpload}
                />
              </div>

              {selectedIds.size > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs"
                  disabled={bulkDownloading}
                  onClick={handleBulkDownload}
                >
                  {bulkDownloading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  ) : (
                    <Download className="h-3.5 w-3.5 mr-1.5" />
                  )}
                  Download {selectedIds.size} file{selectedIds.size > 1 ? "s" : ""}
                </Button>
              )}
            </div>

            {uploadError && (
              <p className="text-xs text-destructive bg-destructive/10 rounded px-2 py-1">{uploadError}</p>
            )}

            {/* Files grouped by category */}
            {files.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No files uploaded yet.</p>
            ) : (
              <div className="space-y-4">
                {Object.entries(groupedFiles).map(([cat, catFiles]) => {
                  if (catFiles.length === 0) return null;
                  const label = FILE_CATEGORIES[cat as FileCategoryKey];
                  return (
                    <div key={cat}>
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                        {label} ({catFiles.length})
                      </p>
                      <div className="space-y-1">
                        {catFiles.map((file) => {
                          const Icon = getFileIcon(file.mimeType);
                          return (
                            <div
                              key={file.id}
                              className="flex items-center gap-3 px-3 py-2 rounded-lg border border-border bg-card hover:bg-muted/30 transition-colors"
                            >
                              <input
                                type="checkbox"
                                checked={selectedIds.has(file.id)}
                                onChange={() => toggleSelect(file.id)}
                                className="h-4 w-4 rounded border-border"
                              />
                              <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{file.filename}</p>
                                <p className="text-xs text-muted-foreground">
                                  {formatFileSize(file.fileSize)} · {file.uploadedByUser?.name ?? "Unknown"} · {new Date(file.uploadedAt).toLocaleDateString()}
                                </p>
                              </div>
                              <div className="flex items-center gap-1">
                                {isPreviewable(file.mimeType) && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 w-7 p-0"
                                    onClick={() => setPreviewFile(file)}
                                    title="Preview"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                  </Button>
                                )}
                                {file.downloadUrl && (
                                  <a href={file.downloadUrl} download={file.filename} target="_blank" rel="noopener noreferrer">
                                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0" title="Download">
                                      <Download className="h-3.5 w-3.5" />
                                    </Button>
                                  </a>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Preview dialog */}
      <Dialog open={!!previewFile} onOpenChange={() => setPreviewFile(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="truncate">{previewFile?.filename}</DialogTitle>
          </DialogHeader>
          {previewFile && previewFile.downloadUrl && (
            previewFile.mimeType?.startsWith("image/") ? (
              <img
                src={previewFile.downloadUrl}
                alt={previewFile.filename}
                className="max-w-full max-h-[70vh] object-contain mx-auto"
              />
            ) : previewFile.mimeType === "application/pdf" ? (
              <iframe
                src={previewFile.downloadUrl}
                className="w-full h-[70vh]"
                title={previewFile.filename}
              />
            ) : null
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
