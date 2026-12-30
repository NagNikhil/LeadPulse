"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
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
import { Plus, Search, ArrowUpDown, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

interface Stage {
  id: string;
  name: string;
  color: string;
}

interface Company {
  id: string;
  name: string;
}

interface Deal {
  id: string;
  title: string;
  value: number;
  expectedCloseDate: string | null;
  stage: Stage;
  company: Company | null;
}

export default function DealsPage() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [stages, setStages] = useState<Stage[]>([]);
  const [pipelineId, setPipelineId] = useState<string>("");
  const [companies, setCompanies] = useState<Company[]>([]);
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<"value" | "title">("value");
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: "",
    value: "",
    stageId: "",
    companyId: "",
    expectedCloseDate: "",
  });

  const loadData = useCallback(async () => {
    try {
      const [dealsRes, pipelinesRes, companiesRes] = await Promise.all([
        fetch("/api/deals"),
        fetch("/api/pipelines"),
        fetch("/api/companies"),
      ]);
      if (dealsRes.ok) {
        const data = await dealsRes.json();
        setDeals(data.deals || []);
      }
      if (pipelinesRes.ok) {
        const data = await pipelinesRes.json();
        const firstPipeline = data.pipelines?.[0];
        if (firstPipeline) {
          setPipelineId(firstPipeline.id);
          setStages(firstPipeline.stages || []);
          setForm((prev) => ({
            ...prev,
            stageId: prev.stageId || firstPipeline.stages?.[0]?.id || "",
          }));
        }
      }
      if (companiesRes.ok) {
        const data = await companiesRes.json();
        setCompanies(data.companies || []);
      }
    } catch {
      toast.error("Failed to load deals");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreate(e: React.FormEvent) {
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
          companyId: form.companyId || undefined,
          expectedCloseDate: form.expectedCloseDate || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create deal");
        return;
      }
      setDeals((prev) => [data.deal, ...prev]);
      setForm({
        title: "",
        value: "",
        stageId: stages[0]?.id || "",
        companyId: "",
        expectedCloseDate: "",
      });
      setDialogOpen(false);
      toast.success("Deal created");
    } catch {
      toast.error("Failed to create deal");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/deals/${id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Failed to delete deal");
        return;
      }
      setDeals((prev) => prev.filter((d) => d.id !== id));
      toast.success("Deal deleted");
    } catch {
      toast.error("Failed to delete deal");
    }
  }

  const filtered = deals
    .filter((d) => {
      const q = search.toLowerCase();
      return (
        d.title.toLowerCase().includes(q) ||
        (d.company?.name && d.company.name.toLowerCase().includes(q)) ||
        d.stage.name.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortKey === "value") return b.value - a.value;
      return a.title.localeCompare(b.title);
    });

  const totalValue = filtered.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Deals</h1>
          <p className="text-muted-foreground">
            {filtered.length} deals &middot; {formatCurrency(totalValue)} total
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
              <DialogDescription>Add a deal to your sales pipeline.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="dealTitle">Deal Title</Label>
                <Input
                  id="dealTitle"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="dealValue">Value (USD)</Label>
                  <Input
                    id="dealValue"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.value}
                    onChange={(e) => setForm({ ...form, value: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dealClose">Expected Close</Label>
                  <Input
                    id="dealClose"
                    type="date"
                    value={form.expectedCloseDate}
                    onChange={(e) => setForm({ ...form, expectedCloseDate: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="dealStage">Stage</Label>
                  <select
                    id="dealStage"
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
                <div className="space-y-1.5">
                  <Label htmlFor="dealCompany">Company</Label>
                  <select
                    id="dealCompany"
                    value={form.companyId}
                    onChange={(e) => setForm({ ...form, companyId: e.target.value })}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="">No company</option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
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
                  {submitting ? "Saving..." : "Create Deal"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search deals..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-2 rounded-xl"
          onClick={() => setSortKey(sortKey === "value" ? "title" : "value")}
        >
          <ArrowUpDown className="h-4 w-4" />
          Sort: {sortKey === "value" ? "Value" : "Title"}
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">Loading deals...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              {search ? "No deals match your search." : "No deals yet. Create your first deal."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left text-xs font-medium text-muted-foreground p-4">Deal</th>
                    <th className="text-left text-xs font-medium text-muted-foreground p-4">Stage</th>
                    <th className="text-left text-xs font-medium text-muted-foreground p-4">Value</th>
                    <th className="text-left text-xs font-medium text-muted-foreground p-4">Close Date</th>
                    <th className="w-10 p-4"></th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filtered.map((deal) => (
                    <tr key={deal.id} className="hover:bg-muted/50 transition-colors">
                      <td className="p-4">
                        <p className="text-sm font-medium">{deal.title}</p>
                        <p className="text-xs text-muted-foreground">{deal.company?.name || "—"}</p>
                      </td>
                      <td className="p-4">
                        <span
                          className="text-xs px-2 py-0.5 rounded-lg border font-medium"
                          style={{
                            borderColor: `${deal.stage.color}55`,
                            color: deal.stage.color,
                            backgroundColor: `${deal.stage.color}15`,
                          }}
                        >
                          {deal.stage.name}
                        </span>
                      </td>
                      <td className="p-4 text-sm font-semibold">{formatCurrency(deal.value)}</td>
                      <td className="p-4 text-sm text-muted-foreground">
                        {deal.expectedCloseDate
                          ? new Date(deal.expectedCloseDate).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="p-4">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-red-600"
                          onClick={() => handleDelete(deal.id)}
                          title="Delete deal"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
