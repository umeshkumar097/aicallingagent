"use client";

import * as React from "react";
import { X, Plus, GripVertical, Save, Play, ArrowDown, Zap, MessageCircle, Phone, GitMerge, Clock, Mail, Globe, Tag, UserPlus, ListChecks } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

const triggerTypes = [
  { type: "NEW_LEAD", label: "New Lead", icon: Zap, color: "bg-purple-500", description: "Triggers when a new lead is created" },
  { type: "WHATSAPP_RECEIVED", label: "WhatsApp Received", icon: MessageCircle, color: "bg-[#25D366]", description: "Triggers on incoming WhatsApp message" },
  { type: "CALL_COMPLETED", label: "Call Completed", icon: Phone, color: "bg-blue-500", description: "Triggers when an AI call ends" },
  { type: "LEAD_STAGE_CHANGED", label: "Lead Stage Changed", icon: GitMerge, color: "bg-orange-500", description: "Triggers when lead stage changes" },
  { type: "SCHEDULED", label: "Scheduled", icon: Clock, color: "bg-teal-500", description: "Triggers on a schedule" },
];

const actionTypes = [
  { type: "SEND_WHATSAPP", label: "Send WhatsApp", icon: MessageCircle, color: "bg-[#25D366]", description: "Send a WhatsApp template message" },
  { type: "TRIGGER_AI_CALL", label: "Trigger AI Call", icon: Phone, color: "bg-blue-500", description: "Initiate an AI-powered call" },
  { type: "ASSIGN_TEAM_MEMBER", label: "Assign Member", icon: UserPlus, color: "bg-indigo-500", description: "Assign lead to a team member" },
  { type: "CREATE_TASK", label: "Create Task", icon: ListChecks, color: "bg-yellow-500", description: "Create a follow-up task" },
  { type: "MOVE_LEAD_STAGE", label: "Move Stage", icon: GitMerge, color: "bg-orange-500", description: "Move lead to a different stage" },
  { type: "ADD_LABEL", label: "Add Label", icon: Tag, color: "bg-pink-500", description: "Add a label to the lead" },
  { type: "WEBHOOK", label: "Webhook", icon: Globe, color: "bg-gray-500", description: "Send data to an external URL" },
];

interface Node {
  id: string;
  type: "trigger" | "action";
  actionType?: string;
  config?: Record<string, any>;
  position: { x: number; y: number };
}

interface WorkflowBuilderProps {
  initialNodes?: Node[];
  onSave: (nodes: Node[]) => void;
  onTest: () => void;
}

export function WorkflowBuilder({ initialNodes = [], onSave, onTest }: WorkflowBuilderProps) {
  const [nodes, setNodes] = React.useState<Node[]>(initialNodes);
  const [selectedNodeId, setSelectedNodeId] = React.useState<string | null>(null);
  const [draggedType, setDraggedType] = React.useState<string | null>(null);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  const addNode = (nodeType: "trigger" | "action", actionType?: string) => {
    const newNode: Node = {
      id: `${nodeType}-${Date.now()}`,
      type: nodeType,
      actionType,
      position: {
        x: 200 + nodes.length * 20,
        y: 150 + nodes.length * 120,
      },
    };
    setNodes([...nodes, newNode]);
    setSelectedNodeId(newNode.id);
  };

  const updateNodeConfig = (id: string, config: Record<string, any>) => {
    setNodes(nodes.map((n) => (n.id === id ? { ...n, config } : n)));
  };

  const removeNode = (id: string) => {
    setNodes(nodes.filter((n) => n.id !== id));
    if (selectedNodeId === id) setSelectedNodeId(null);
  };

  const handleDragStart = (e: React.DragEvent, type: string) => {
    setDraggedType(type);
    e.dataTransfer.effectAllowed = "copy";
  };

  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (draggedType) {
      const isTrigger = triggerTypes.some((t) => t.type === draggedType);
      addNode(isTrigger ? "trigger" : "action", draggedType);
      setDraggedType(null);
    }
  };

  const triggerNode = nodes.find((n) => n.type === "trigger");
  const actionNodes = nodes.filter((n) => n.type === "action");

  return (
    <div className="flex h-[calc(100vh-8rem)] rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      <div className="w-64 border-r border-gray-200 bg-gray-50 p-4 overflow-y-auto">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Triggers</h3>
        <div className="space-y-2 mb-6">
          {triggerTypes.map((trigger) => (
            <div
              key={trigger.type}
              draggable
              onDragStart={(e) => handleDragStart(e, trigger.type)}
              className="flex cursor-grab items-center gap-3 rounded-lg border border-gray-200 bg-white p-3 shadow-sm hover:shadow-md transition-shadow active:cursor-grabbing"
            >
              <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg", trigger.color)}>
                <trigger.icon className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">{trigger.label}</p>
                <p className="text-xs text-gray-400">+ Drag to canvas</p>
              </div>
            </div>
          ))}
        </div>

        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Actions</h3>
        <div className="space-y-2">
          {actionTypes.map((action) => (
            <div
              key={action.type}
              draggable
              onDragStart={(e) => handleDragStart(e, action.type)}
              className="flex cursor-grab items-center gap-3 rounded-lg border border-gray-200 bg-white p-3 shadow-sm hover:shadow-md transition-shadow active:cursor-grabbing"
            >
              <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg", action.color)}>
                <action.icon className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">{action.label}</p>
                <p className="text-xs text-gray-400">+ Drag to canvas</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        className="flex-1 relative overflow-auto bg-[#f8fafc] bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] bg-[length:20px_20px]"
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleCanvasDrop}
      >
        <div className="absolute inset-0 p-8">
          {nodes.length === 0 && (
            <div className="flex h-full items-center justify-center">
              <div className="text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
                  <Plus className="h-8 w-8 text-gray-400" />
                </div>
                <p className="text-sm font-medium text-gray-700">Drag triggers & actions here</p>
                <p className="text-xs text-gray-400 mt-1">or click a node type above to add it</p>
              </div>
            </div>
          )}

          <div className="flex flex-col items-center gap-4">
            {nodes.map((node, index) => {
              const triggerDef = triggerTypes.find((t) => t.type === node.actionType);
              const actionDef = actionTypes.find((a) => a.type === node.actionType);
              const def = node.type === "trigger" ? triggerDef : actionDef;
              const Icon = def?.icon || Zap;
              const color = def?.color || "bg-gray-500";

              return (
                <React.Fragment key={node.id}>
                  <div
                    onClick={() => setSelectedNodeId(node.id)}
                    className={cn(
                      "relative w-72 cursor-pointer rounded-xl border-2 bg-white shadow-sm transition-all",
                      selectedNodeId === node.id
                        ? "border-blue-500 shadow-md"
                        : "border-gray-200 hover:border-gray-300",
                      node.type === "trigger" ? "rounded-full" : "rounded-xl",
                    )}
                  >
                    <div className="flex items-center gap-3 px-4 py-3">
                      <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg", color)}>
                        <Icon className="h-5 w-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={node.type === "trigger" ? "primary" : "default"}
                            size="sm"
                          >
                            {node.type === "trigger" ? "TRIGGER" : "ACTION"}
                          </Badge>
                          <span className="text-sm font-medium text-gray-900 truncate">
                            {def?.label || node.actionType || "Unknown"}
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {def?.description || "No description"}
                        </p>
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); removeNode(node.id); }}
                        className="rounded p-1 text-gray-300 hover:text-red-500 hover:bg-red-50"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {index < nodes.length - 1 && (
                    <div className="flex flex-col items-center">
                      <ArrowDown className="h-5 w-5 text-gray-300" />
                    </div>
                  )}
                </React.Fragment>
              );
            })}

            {nodes.length > 0 && (
              <button
                onClick={() => addNode("action", "SEND_WHATSAPP")}
                className="flex items-center gap-2 rounded-full border-2 border-dashed border-gray-300 px-4 py-2 text-sm text-gray-500 hover:border-blue-400 hover:text-blue-600 transition-colors"
              >
                <Plus className="h-4 w-4" /> Add Action
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="w-72 border-l border-gray-200 bg-gray-50 p-4 overflow-y-auto">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">Configuration</h3>
        {selectedNode ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Badge variant={selectedNode.type === "trigger" ? "primary" : "default"}>
                {selectedNode.type.toUpperCase()}
              </Badge>
              <span className="text-xs text-gray-400">{selectedNode.id}</span>
            </div>

            <Input
              label="Node Label"
              placeholder={selectedNode.actionType || "Node"}
              value={selectedNode.actionType || ""}
              onChange={() => {}}
            />

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Configuration</label>
              <textarea
                className="w-full rounded-lg border border-gray-200 p-3 text-sm"
                rows={6}
                placeholder="Configure your node settings here..."
                value={JSON.stringify(selectedNode.config || {}, null, 2)}
                onChange={(e) => {
                  try {
                    updateNodeConfig(selectedNode.id, JSON.parse(e.target.value));
                  } catch {}
                }}
              />
            </div>

            <Button variant="danger" size="sm" className="w-full" onClick={() => removeNode(selectedNode.id)}>
              Remove Node
            </Button>
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-sm text-gray-400">Select a node to configure</p>
          </div>
        )}
      </div>

      <div className="absolute bottom-4 right-4 flex items-center gap-2 z-10">
        <Button variant="outline" onClick={onTest}>
          <Play className="h-4 w-4 mr-2" /> Test
        </Button>
        <Button onClick={() => onSave(nodes)}>
          <Save className="h-4 w-4 mr-2" /> Save
        </Button>
      </div>
    </div>
  );
}
