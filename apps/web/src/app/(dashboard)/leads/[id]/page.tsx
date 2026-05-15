"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Phone,
  Mail,
  Building2,
  MapPin,
  Calendar,
  MessageCircle,
  Star,
  UserCheck,
  Trash2,
  Edit3,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getLead, updateLead, deleteLead, getCalls } from "@/lib/api";
import { Call, Message } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { PageLoader } from "@/components/ui/loading";
import {
  formatDate,
  formatPhone,
  getStageColor,
  getStageLabel,
} from "@/lib/utils";

const stages = [
  { value: "NEW_LEAD", label: "New Lead" },
  { value: "HOT_LEAD", label: "Hot Lead" },
  { value: "INTERESTED", label: "Interested" },
  { value: "FOLLOW_UP", label: "Follow-up" },
  { value: "APPOINTMENT_BOOKED", label: "Appointment Booked" },
  { value: "CLOSED", label: "Closed" },
  { value: "LOST", label: "Lost" },
];

export default function LeadDetailPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const id = params.id as string;

  const { data: lead, isLoading } = useQuery({
    queryKey: ["lead", id],
    queryFn: () => getLead(id),
    select: (res) => res.data,
  });

  const { data: callsData } = useQuery({
    queryKey: ["calls", "lead", id],
    queryFn: () => getCalls({ leadId: id }),
    select: (res) => res.data?.calls as Call[],
    enabled: !!id,
  });

  const updateMutation = useMutation({
    mutationFn: (data: Record<string, any>) => updateLead(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["lead", id] }),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteLead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      router.push("/leads");
    },
  });

  if (isLoading || !lead) return <PageLoader />;

  const fullName = `${lead.firstName}${lead.lastName ? " " + lead.lastName : ""}`;
  const calls: Call[] = callsData || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.push("/leads")}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-4">
                  <Avatar name={fullName} size="xl" />
                  <div>
                    <h1 className="text-xl font-bold text-gray-900">{fullName}</h1>
                    <p className="text-sm text-gray-500">Lead ID: {id.slice(0, 8)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm">
                    <Edit3 className="h-4 w-4 mr-1" /> Edit
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => { if (confirm("Delete this lead?")) deleteMutation.mutate(); }}
                  >
                    <Trash2 className="h-4 w-4 mr-1" /> Delete
                  </Button>
                </div>
              </div>

              <div className="flex items-center gap-3 mb-6">
                <Select
                  value={lead.stage}
                  onValueChange={(stage) => updateMutation.mutate({ stage })}
                  options={stages}
                  className="w-48"
                />
                <Button variant="outline" size="sm">
                  <UserCheck className="h-4 w-4 mr-1" /> Assign
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1">
                  <p className="text-xs text-gray-500">Phone</p>
                  <a
                    href={`tel:${lead.phone}`}
                    className="flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
                  >
                    <Phone className="h-3.5 w-3.5" /> {formatPhone(lead.phone)}
                  </a>
                </div>
                {lead.email && (
                  <div className="space-y-1">
                    <p className="text-xs text-gray-500">Email</p>
                    <a
                      href={`mailto:${lead.email}`}
                      className="flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 truncate"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0" /> {lead.email}
                    </a>
                  </div>
                )}
                {lead.company && (
                  <div className="space-y-1">
                    <p className="text-xs text-gray-500">Company</p>
                    <p className="flex items-center gap-1.5 text-sm text-gray-700">
                      <Building2 className="h-3.5 w-3.5 text-gray-400" /> {lead.company}
                    </p>
                  </div>
                )}
                <div className="space-y-1">
                  <p className="text-xs text-gray-500">Score</p>
                  <p className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                    <Star className="h-3.5 w-3.5 text-yellow-500" /> {lead.score}/100
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-gray-500">Source</p>
                  <Badge variant="info" size="sm">{lead.source}</Badge>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-gray-500">Created</p>
                  <p className="flex items-center gap-1.5 text-sm text-gray-700">
                    <Calendar className="h-3.5 w-3.5 text-gray-400" /> {formatDate(lead.createdAt, "long")}
                  </p>
                </div>
                {lead.city && (
                  <div className="space-y-1">
                    <p className="text-xs text-gray-500">Location</p>
                    <p className="flex items-center gap-1.5 text-sm text-gray-700">
                      <MapPin className="h-3.5 w-3.5 text-gray-400" /> {lead.city}{lead.state ? `, ${lead.state}` : ""}
                    </p>
                  </div>
                )}
              </div>

              {lead.tags && lead.tags.length > 0 && (
                <div className="mt-6 space-y-2">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Tags</p>
                  <div className="flex flex-wrap gap-1.5">
                    {lead.tags.map((tag: string) => (
                      <Badge key={tag} variant="default" size="sm">{tag}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {lead.notes && (
                <div className="mt-6 space-y-2">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Notes</p>
                  <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3">{lead.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Call History</CardTitle>
            </CardHeader>
            <CardContent>
              {calls.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-6">No calls yet</p>
              ) : (
                <div className="space-y-3">
                  {calls.slice(0, 5).map((call) => (
                    <div key={call.id} className="flex items-center justify-between rounded-lg bg-gray-50 p-3">
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-700">{formatPhone(call.toNumber)}</p>
                          <p className="text-xs text-gray-500">{formatDate(call.createdAt, "relative")}</p>
                        </div>
                      </div>
                      <Badge
                        variant={
                          call.status === "COMPLETED" ? "success" :
                          call.status === "FAILED" ? "danger" : "warning"
                        }
                        size="sm"
                      >
                        {call.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
