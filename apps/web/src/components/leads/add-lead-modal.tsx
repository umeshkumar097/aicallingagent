"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { createLead } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const leadSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().optional(),
  phone: z.string().min(10, "Valid phone number required").max(15),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  company: z.string().optional(),
  source: z.string().min(1, "Source is required"),
  notes: z.string().optional(),
  tags: z.string().optional(),
  assignedToId: z.string().optional(),
});

type LeadFormData = z.infer<typeof leadSchema>;

const sourceOptions = [
  { value: "WEBSITE", label: "Website" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "INSTAGRAM", label: "Instagram" },
  { value: "FACEBOOK", label: "Facebook" },
  { value: "TWITTER", label: "Twitter" },
  { value: "REFERRAL", label: "Referral" },
  { value: "MANUAL", label: "Manual" },
  { value: "IMPORT", label: "Import" },
];

interface AddLeadModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function AddLeadModal({ open, onOpenChange, onSuccess }: AddLeadModalProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<LeadFormData>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      phone: "",
      email: "",
      company: "",
      source: "MANUAL",
      notes: "",
      tags: "",
    },
  });

  const handleFormSubmit = async (data: LeadFormData) => {
    setIsSubmitting(true);
    try {
      const payload = {
        ...data,
        tags: data.tags ? data.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
      };
      await createLead(payload);
      toast.success("Lead created successfully");
      reset();
      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to create lead");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add New Lead</DialogTitle>
          <DialogDescription>
            Enter the lead details to add them to your pipeline.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="First Name *"
              placeholder="Rahul"
              {...register("firstName")}
              error={errors.firstName?.message}
            />
            <Input
              label="Last Name"
              placeholder="Sharma"
              {...register("lastName")}
            />
          </div>

          <Input
            label="Phone *"
            placeholder="9876543210"
            showPhonePrefix
            {...register("phone")}
            error={errors.phone?.message}
          />

          <Input
            label="Email"
            type="email"
            placeholder="rahul@example.com"
            {...register("email")}
            error={errors.email?.message}
          />

          <Input
            label="Company"
            placeholder="Acme Corp"
            {...register("company")}
          />

          <Select
            label="Source"
            value={watch("source")}
            onValueChange={(v) => setValue("source", v)}
            options={sourceOptions}
            error={errors.source?.message}
          />

          <div className="space-y-1.5">
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Notes</label>
            <textarea
              {...register("notes")}
              rows={3}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Any additional notes..."
            />
          </div>

          <Input
            label="Tags (comma separated)"
            placeholder="hot, qualified, mumbai"
            {...register("tags")}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Add Lead
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
