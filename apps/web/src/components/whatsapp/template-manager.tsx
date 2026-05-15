"use client";

import * as React from "react";
import { Plus, Edit3, Trash2, Copy, CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

interface Template {
  id: string;
  name: string;
  category: "MARKETING" | "UTILITY" | "AUTHENTICATION";
  language: string;
  body: string;
  header?: { type: "text" | "image"; value: string };
  footer?: string;
  buttons: { type: "url" | "phone" | "quick_reply"; text: string; value?: string }[];
  status: "APPROVED" | "PENDING" | "REJECTED";
}

const categories = [
  { value: "MARKETING", label: "Marketing" },
  { value: "UTILITY", label: "Utility" },
  { value: "AUTHENTICATION", label: "Authentication" },
];

const languages = [
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
  { value: "gu", label: "Gujarati" },
  { value: "mr", label: "Marathi" },
  { value: "bn", label: "Bengali" },
  { value: "ta", label: "Tamil" },
  { value: "te", label: "Telugu" },
];

interface TemplateManagerProps {
  templates?: Template[];
  onCreateTemplate?: (template: Partial<Template>) => void;
  onEditTemplate?: (id: string, template: Partial<Template>) => void;
  onDeleteTemplate?: (id: string) => void;
}

const defaultTemplates: Template[] = [];

export function TemplateManager({
  templates = defaultTemplates,
  onCreateTemplate = () => {},
  onEditTemplate = () => {},
  onDeleteTemplate = () => {},
}: TemplateManagerProps) {
  const [showCreateModal, setShowCreateModal] = React.useState(false);
  const [editingTemplate, setEditingTemplate] = React.useState<Template | null>(null);
  const [formData, setFormData] = React.useState({
    name: "",
    category: "UTILITY" as string,
    language: "en",
    body: "",
    headerType: "none" as "none" | "text" | "image",
    headerValue: "",
    footer: "",
    buttons: [] as { type: "url" | "phone" | "quick_reply"; text: string; value?: string }[],
  });

  const resetForm = () => {
    setFormData({
      name: "",
      category: "UTILITY",
      language: "en",
      body: "",
      headerType: "none",
      headerValue: "",
      footer: "",
      buttons: [],
    });
  };

  const handleCreate = () => {
    onCreateTemplate({
      name: formData.name,
      category: formData.category as "MARKETING" | "UTILITY" | "AUTHENTICATION",
      language: formData.language,
      body: formData.body,
      header: formData.headerType !== "none" ? { type: formData.headerType as "text" | "image", value: formData.headerValue } : undefined,
      footer: formData.footer,
      buttons: formData.buttons,
    });
    setShowCreateModal(false);
    resetForm();
  };

  const handleEdit = () => {
    if (!editingTemplate) return;
    onEditTemplate(editingTemplate.id, {
      name: formData.name,
      category: formData.category as "MARKETING" | "UTILITY" | "AUTHENTICATION",
      language: formData.language,
      body: formData.body,
      header: formData.headerType !== "none" ? { type: formData.headerType as "text" | "image", value: formData.headerValue } : undefined,
      footer: formData.footer,
      buttons: formData.buttons,
    });
    setEditingTemplate(null);
  };

  const openEdit = (t: Template) => {
    setEditingTemplate(t);
    setFormData({
      name: t.name,
      category: t.category,
      language: t.language,
      body: t.body,
      headerType: t.header?.type || "none",
      headerValue: t.header?.value || "",
      footer: t.footer || "",
      buttons: t.buttons,
    });
  };

  const addButton = () => {
    setFormData((d) => ({
      ...d,
      buttons: [...d.buttons, { type: "quick_reply", text: "", value: "" }],
    }));
  };

  const removeButton = (index: number) => {
    setFormData((d) => ({
      ...d,
      buttons: d.buttons.filter((_, i) => i !== index),
    }));
  };

  const updateButton = (index: number, field: string, value: string) => {
    setFormData((d) => {
      const buttons = [...d.buttons];
      buttons[index] = { ...buttons[index], [field]: value };
      return { ...d, buttons };
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Message Templates</h2>
        <Button onClick={() => { resetForm(); setShowCreateModal(true); }}>
          <Plus className="h-4 w-4 mr-2" /> Create Template
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map((template) => (
          <div key={template.id} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h4 className="text-sm font-semibold text-gray-900">{template.name}</h4>
                <p className="text-xs text-gray-500 mt-0.5">ID: {template.id.slice(0, 8)}</p>
              </div>
              <Badge
                variant={
                  template.status === "APPROVED" ? "success" :
                  template.status === "PENDING" ? "warning" : "danger"
                }
                size="sm"
              >
                {template.status}
              </Badge>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-3">
              <Badge variant="primary" size="sm">{template.category}</Badge>
              <Badge variant="default" size="sm">{template.language.toUpperCase()}</Badge>
            </div>

            <div className="rounded-lg bg-gray-50 p-3 mb-3">
              <p className="text-xs text-gray-700 whitespace-pre-wrap">{template.body}</p>
            </div>

            {template.buttons.length > 0 && (
              <div className="space-y-1 mb-3">
                <p className="text-[10px] font-medium text-gray-500 uppercase">Buttons</p>
                {template.buttons.map((btn, i) => (
                  <p key={i} className="text-xs text-gray-600">• {btn.text}</p>
                ))}
              </div>
            )}

            <div className="flex items-center gap-1 border-t border-gray-100 pt-3">
              <Button variant="ghost" size="sm" onClick={() => openEdit(template)}>
                <Edit3 className="h-3.5 w-3.5 mr-1" /> Edit
              </Button>
              <Button variant="ghost" size="sm" onClick={() => onDeleteTemplate(template.id)}>
                <Trash2 className="h-3.5 w-3.5 mr-1 text-red-500" />
              </Button>
              <Button variant="ghost" size="sm">
                <Copy className="h-3.5 w-3.5 mr-1" /> Duplicate
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={showCreateModal || !!editingTemplate} onOpenChange={(o) => {
        if (!o) { setShowCreateModal(false); setEditingTemplate(null); }
      }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingTemplate ? "Edit Template" : "Create Template"}</DialogTitle>
            <DialogDescription>
              {editingTemplate ? "Edit the WhatsApp message template." : "Create a new WhatsApp message template for your campaigns."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Input
              label="Template Name"
              placeholder="order_confirmation"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />

            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Category"
                value={formData.category}
                onValueChange={(v) => setFormData({ ...formData, category: v })}
                options={categories}
              />
              <Select
                label="Language"
                value={formData.language}
                onValueChange={(v) => setFormData({ ...formData, language: v })}
                options={languages}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Header</label>
              <Select
                value={formData.headerType}
                onValueChange={(v) => setFormData({ ...formData, headerType: v as any })}
                options={[
                  { value: "none", label: "No header" },
                  { value: "text", label: "Text" },
                  { value: "image", label: "Image" },
                ]}
              />
              {formData.headerType !== "none" && (
                <Input
                  placeholder={formData.headerType === "text" ? "Header text" : "Image URL"}
                  value={formData.headerValue}
                  onChange={(e) => setFormData({ ...formData, headerValue: e.target.value })}
                />
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">
                Body <span className="text-red-500">*</span>
                <span className="text-xs text-gray-400 ml-2">Use {'{{variable}}'} for dynamic values</span>
              </label>
              <textarea
                value={formData.body}
                onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                rows={4}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Hi {{1}}, your order {{2}} has been confirmed!"
              />
            </div>

            <Input
              label="Footer"
              placeholder="Reply STOP to unsubscribe"
              value={formData.footer}
              onChange={(e) => setFormData({ ...formData, footer: e.target.value })}
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">Buttons</label>
                <Button variant="outline" size="xs" onClick={addButton}>+ Add Button</Button>
              </div>
              {formData.buttons.map((btn, i) => (
                <div key={i} className="flex items-center gap-2">
                  <select
                    value={btn.type}
                    onChange={(e) => updateButton(i, "type", e.target.value)}
                    className="h-9 rounded-lg border border-gray-200 px-2 text-xs"
                  >
                    <option value="quick_reply">Quick Reply</option>
                    <option value="url">URL</option>
                    <option value="phone">Phone</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Button text"
                    value={btn.text}
                    onChange={(e) => updateButton(i, "text", e.target.value)}
                    className="h-9 flex-1 rounded-lg border border-gray-200 px-2 text-sm"
                  />
                  {(btn.type === "url" || btn.type === "phone") && (
                    <input
                      type="text"
                      placeholder={btn.type === "url" ? "URL" : "Phone"}
                      value={btn.value || ""}
                      onChange={(e) => updateButton(i, "value", e.target.value)}
                      className="h-9 flex-1 rounded-lg border border-gray-200 px-2 text-sm"
                    />
                  )}
                  <button onClick={() => removeButton(i)} className="text-red-500 hover:text-red-700 p-1">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => { setShowCreateModal(false); setEditingTemplate(null); }}>
                Cancel
              </Button>
              <Button onClick={editingTemplate ? handleEdit : handleCreate}>
                {editingTemplate ? "Save Changes" : "Create Template"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
