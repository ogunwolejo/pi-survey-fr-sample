"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, Check, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/src/lib/api-client";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";

interface ResearchField {
  id: string;
  fieldName: string;
  fieldValue: string;
  createdBy: string | null;
  createdByUser: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

interface ResearchFieldsSectionProps {
  orderId: string;
  fields: ResearchField[];
  canEdit: boolean;
  onFieldsChanged: () => void;
}

const WRITE_ROLES = new Set(["pls_reviewer", "super_admin", "admin", "office_manager"]);

export function ResearchFieldsSection({
  orderId,
  fields,
  canEdit,
  onFieldsChanged,
}: ResearchFieldsSectionProps) {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newValue, setNewValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleAdd() {
    if (!newName.trim() || !newValue.trim()) return;
    setSaving(true);
    try {
      await api.post(`/api/orders/${orderId}/research-fields`, {
        fieldName: newName.trim(),
        fieldValue: newValue.trim(),
      });
      toast.success(`Field "${newName}" added`);
      setNewName("");
      setNewValue("");
      setAdding(false);
      onFieldsChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add field");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdate(fieldId: string) {
    if (!editValue.trim()) return;
    setSaving(true);
    try {
      await api.patch(`/api/orders/${orderId}/research-fields/${fieldId}`, {
        fieldValue: editValue.trim(),
      });
      toast.success("Field updated");
      setEditingId(null);
      onFieldsChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update field");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(fieldId: string) {
    setDeletingId(fieldId);
    try {
      await api.delete(`/api/orders/${orderId}/research-fields/${fieldId}`);
      toast.success("Field deleted");
      onFieldsChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete field");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-3">
      {fields.length === 0 && !adding && (
        <p className="text-sm text-muted-foreground text-center py-4">
          No custom research fields added yet.
        </p>
      )}

      {fields.map((field) => (
        <div
          key={field.id}
          className="flex items-start justify-between gap-3 py-2 border-b border-border last:border-0"
        >
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-muted-foreground">{field.fieldName}</p>
            {editingId === field.id ? (
              <div className="flex items-center gap-2 mt-1">
                <Input
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  className="h-7 text-sm"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void handleUpdate(field.id);
                    if (e.key === "Escape") setEditingId(null);
                  }}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0"
                  disabled={saving}
                  onClick={() => void handleUpdate(field.id)}
                >
                  {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0"
                  onClick={() => setEditingId(null)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ) : (
              <p className="text-sm text-foreground">{field.fieldValue}</p>
            )}
          </div>
          {canEdit && editingId !== field.id && (
            <div className="flex items-center gap-1 shrink-0">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => {
                  setEditingId(field.id);
                  setEditValue(field.fieldValue);
                }}
              >
                <Pencil className="h-3 w-3" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-destructive hover:text-destructive"
                disabled={deletingId === field.id}
                onClick={() => void handleDelete(field.id)}
              >
                {deletingId === field.id ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Trash2 className="h-3 w-3" />
                )}
              </Button>
            </div>
          )}
        </div>
      ))}

      {adding && (
        <div className="space-y-2 p-3 border border-dashed border-border rounded-lg bg-muted/20">
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-xs">Field Name</Label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. HOA Name"
                className="h-8 text-sm"
                autoFocus
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Value</Label>
              <Input
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder="e.g. Lakewood Hills HOA"
                className="h-8 text-sm"
                onKeyDown={(e) => {
                  if (e.key === "Enter") void handleAdd();
                }}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" className="text-xs" onClick={() => { setAdding(false); setNewName(""); setNewValue(""); }}>
              Cancel
            </Button>
            <Button size="sm" className="text-xs" disabled={saving || !newName.trim() || !newValue.trim()} onClick={() => void handleAdd()}>
              {saving ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Check className="h-3 w-3 mr-1" />}
              Add Field
            </Button>
          </div>
        </div>
      )}

      {canEdit && !adding && (
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 text-xs w-full"
          onClick={() => setAdding(true)}
        >
          <Plus className="h-3.5 w-3.5" />
          Add Custom Field
        </Button>
      )}
    </div>
  );
}
