"use client";

import { useState, useEffect } from "react";
import { Download, ExternalLink, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Button } from "@/src/components/ui/button";
import { api } from "@/src/lib/api-client";

interface InvoicePreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoiceId: string;
  invoiceNumber: string;
  quickbooksInvoiceId?: string | null;
}

export function InvoicePreviewModal({
  open,
  onOpenChange,
  invoiceId,
  invoiceNumber,
  quickbooksInvoiceId,
}: InvoicePreviewModalProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !invoiceId) return;
    setLoading(true);
    setError(null);

    api
      .get<{ previewUrl: string }>(`/api/payments/invoice/${invoiceId}/preview`)
      .then((res) => {
        setPreviewUrl(res.data.previewUrl);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load preview");
      })
      .finally(() => setLoading(false));
  }, [open, invoiceId]);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/api/payments/invoice/${invoiceId}/pdf`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("pi_auth_token") ?? ""}`,
          },
        },
      );

      if (!response.ok) throw new Error("PDF download failed");

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invoice-${invoiceNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Invoice {invoiceNumber}</DialogTitle>
        </DialogHeader>

        {error && (
          <div className="bg-destructive/10 text-destructive text-sm rounded-md p-3">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-4">
            {quickbooksInvoiceId && (
              <div className="text-sm text-muted-foreground">
                Stripe Checkout ID:{" "}
                <span className="font-mono text-xs">{quickbooksInvoiceId}</span>
              </div>
            )}

            <div className="flex gap-2">
              {previewUrl && (
                <Button variant="outline" asChild className="flex-1">
                  <a href={previewUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    View secure payment page
                  </a>
                </Button>
              )}
              <Button
                onClick={() => void handleDownload()}
                disabled={downloading}
                className="flex-1"
              >
                {downloading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Download className="h-4 w-4 mr-2" />
                )}
                Download PDF
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
