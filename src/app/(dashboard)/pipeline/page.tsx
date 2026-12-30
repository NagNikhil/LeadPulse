"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/utils";
import { Plus } from "lucide-react";
import toast from "react-hot-toast";

interface Deal {
  id: string;
  title: string;
  value: number;
  stageId: string;
  company: { id: string; name: string } | null;
}

interface Stage {
  id: string;
  name: string;
  color: string;
  position: number;
  deals: Deal[];
}

export default function PipelinePage() {
  const [pipelineId, setPipelineId] = useState<string>("");
  const [stages, setStages] = useState<Stage[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggingDealId, setDraggingDealId] = useState<string | null>(null);
  const [dragOverStageId, setDragOverStageId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ title: "", value: "", stageId: "" });

  const loadPipeline = useCallback(async () => {
    try {
      const res = await fetch("/api/pipelines");
      if (res.ok) {
        const data = await res.json();
        const first = data.pipelines?.[0];
        if (first) {
          setPipelineId(first.id);
          setStages(first.stages || []);
          setForm((prev) => ({
            ...prev,
            stageId: prev.stageId || first.stages?.[0]?.id || "",
          }));
        }
      }
    } catch {
      toast.error("Failed to load pipeline");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPipeline();
  }, [loadPipeline]);

  async function moveDealToStage(dealId: string, targetStageId: string) {
    let sourceStageId = "";
    let movedDeal: Deal | undefined;

    for (const s of stages) {
      const found = s.deals.find((d) => d.id === dealId);
      if (found) {
        sourceStageId = s.id;
        movedDeal = found;
        break;
      }
    }

    if (!movedDeal || sourceStageId === targetStageId) return;

    const previousStages = stages;
    setStages((prev) =>
      prev.map((stage) => {
        if (stage.id === sourceStageId) {
          return { ...stage, deals: stage.deals.filter((d) => d.id !== dealId) };
        }
        if (stage.id === targetStageId) {
          return {
            ...stage,
            deals: [{ ...movedDeal!, stageId: targetStageId }, ...stage.deals],
          };
        }
        return stage;
      })
    );

    try {
      const res = await fetch(`/api/deals/${dealId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stageId: targetStageId }),
      });
      if (!res.ok) {
        setStages(previousStages);
        toast.error("Failed to move deal");
      }
    } catch {
      setStages(previousStages);
      toast.error("Failed to move deal");
    }
  }

  async function handleCreateDeal(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/deals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          value: Number(form.value) || 0,
          pipelineId: pipelineId || undefined,
          stageId: form.stageId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create deal");
        return;
      }
      setStages((prev) =>
        prev.map((s) =>
          s.id === data.deal.stageId
            ? { ...s, deals: [data.deal, ...s.deals] }
            : s
        )
      );
      setForm({ title: "", value: "", stageId: stages[0]?.id || "" });
      setDialogOpen(false);
      toast.success("Deal added to pipeline");
    } catch {
      toast.error("Failed to create deal");
    } finally {
      setSubmitting(false);
    }
  }

  const totalPipelineValue = stages.reduce(
    (sum, stage) => sum + stage.deals.reduce((s, d) => s + d.value, 0),
    0
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Pipeline</h1>
          <p className="text-muted-foreground">
            Drag deals between stages &middot; {formatCurrency(totalPipelineValue)} total
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2 rounded-xl">
              <Plus className="h-4 w-4" />
              New Deal
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Deal</DialogTitle>
              <DialogDescription>Add a deal directly to your pipeline.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateDeal} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="pipeDealTitle">Title</Label>
                <Input
                  id="pipeDealTitle"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="pipeDealValue">Value (USD)</Label>
                  <Input
                    id="pipeDealValue"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.value}
                    onChange={(e) => setForm({ ...form, value: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pipeDealStage">Stage</Label>
                  <select
                    id="pipeDealStage"
                    value={form.stageId}
                    onChange={(e) => setForm({ ...form, stageId: e.target.value })}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    {stages.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Saving..." : "Add Deal"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-muted-foreground">Loading pipeline...</div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {stages.map((stage) => {
            const stageTotal = stage.deals.reduce((sum, d) => sum + d.value, 0);
            const isOver = dragOverStageId === stage.id;

            return (
              <div
                key={stage.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStageId(stage.id);
                }}
                onDragLeave={() => setDragOverStageId(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverStageId(null);
                  const id = e.dataTransfer.getData("text/plain") || draggingDealId;
                  if (id) moveDealToStage(id, stage.id);
                  setDraggingDealId(null);
                }}
                className={`w-[280px] shrink-0 rounded-2xl border p-3 transition-colors ${
                  isOver ? "border-emerald-500 bg-emerald-500/5" : "bg-muted/30"
                }`}
              >
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: stage.color }}
                    />
                    <h2 className="text-sm font-semibold">{stage.name}</h2>
                    <span className="text-xs text-muted-foreground">{stage.deals.length}</span>
                  </div>
                  <span className="text-xs font-medium text-muted-foreground">
                    {formatCurrency(stageTotal)}
                  </span>
                </div>

                <div className="space-y-2.5 min-h-[120px]">
                  {stage.deals.map((deal) => (
                    <Card
                      key={deal.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", deal.id);
                        setDraggingDealId(deal.id);
                      }}
                      onDragEnd={() => {
                        setDraggingDealId(null);
                        setDragOverStageId(null);
                      }}
                      className="cursor-grab active:cursor-grabbing hover:card-shadow-hover transition-all"
                    >
                      <CardHeader className="p-3 pb-1">
                        <CardTitle className="text-sm font-medium leading-snug">
                          {deal.title}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-3 pt-1 flex items-center justify-between">
                        <span className="text-xs text-muted-foreground truncate">
                          {deal.company?.name || "No company"}
                        </span>
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(deal.value)}
                        </span>
                      </CardContent>
                    </Card>
                  ))}
                  {stage.deals.length === 0 && (
                    <div className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
                      Drop deals here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
