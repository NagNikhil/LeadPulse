"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatCurrency, formatRelativeTime } from "@/lib/utils";
import {
  Target,
  Users,
  Building2,
  DollarSign,
  Plus,
  Clock,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface Deal {
  id: string;
  title: string;
  value: number;
  stage: { name: string; color: string };
  company: { name: string } | null;
  createdAt: string;
}

interface Task {
  id: string;
  title: string;
  priority: string;
  status: string;
  dueDate: string | null;
}

interface Stage {
  id: string;
  name: string;
  color: string;
  deals: { value: number }[];
}

export default function DashboardPage() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [stages, setStages] = useState<Stage[]>([]);
  const [contactCount, setContactCount] = useState(0);
  const [companyCount, setCompanyCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/deals").then((r) => (r.ok ? r.json() : { deals: [] })),
      fetch("/api/contacts").then((r) => (r.ok ? r.json() : { contacts: [] })),
      fetch("/api/companies").then((r) => (r.ok ? r.json() : { companies: [] })),
      fetch("/api/tasks").then((r) => (r.ok ? r.json() : { tasks: [] })),
      fetch("/api/pipelines").then((r) => (r.ok ? r.json() : { pipelines: [] })),
    ])
      .then(([dealsData, contactsData, companiesData, tasksData, pipelinesData]) => {
        setDeals(dealsData.deals || []);
        setContactCount((contactsData.contacts || []).length);
        setCompanyCount((companiesData.companies || []).length);
        setTasks(tasksData.tasks || []);
        setStages(pipelinesData.pipelines?.[0]?.stages || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const totalPipelineValue = deals.reduce((sum, d) => sum + d.value, 0);
  const wonValue = deals
    .filter((d) => d.stage.name.toLowerCase().includes("won"))
    .reduce((sum, d) => sum + d.value, 0);
  const pendingTasks = tasks.filter((t) => t.status !== "COMPLETED");

  const chartData = stages.map((stage) => ({
    stage: stage.name,
    value: stage.deals.reduce((sum, d) => sum + d.value, 0),
    count: stage.deals.length,
  }));

  if (loading) {
    return <div className="p-8 text-center text-sm text-muted-foreground">Loading dashboard...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Live overview of your sales pipeline</p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm" className="rounded-xl gap-2">
            <Link href="/pipeline">
              View Pipeline <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild size="sm" className="rounded-xl gap-2">
            <Link href="/deals">
              <Plus className="h-4 w-4" /> New Deal
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Pipeline Value</p>
              <p className="text-2xl font-bold mt-1">{formatCurrency(totalPipelineValue)}</p>
              <p className="text-xs text-muted-foreground mt-1">{deals.length} active deals</p>
            </div>
            <div className="rounded-xl bg-emerald-100 dark:bg-emerald-500/10 p-3">
              <DollarSign className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Closed Won</p>
              <p className="text-2xl font-bold mt-1">{formatCurrency(wonValue)}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {totalPipelineValue > 0 ? Math.round((wonValue / totalPipelineValue) * 100) : 0}% of total
              </p>
            </div>
            <div className="rounded-xl bg-emerald-100 dark:bg-emerald-500/10 p-3">
              <Target className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Contacts</p>
              <p className="text-2xl font-bold mt-1">{contactCount}</p>
              <p className="text-xs text-muted-foreground mt-1">{pendingTasks.length} open tasks</p>
            </div>
            <div className="rounded-xl bg-emerald-100 dark:bg-emerald-500/10 p-3">
              <Users className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Companies</p>
              <p className="text-2xl font-bold mt-1">{companyCount}</p>
              <p className="text-xs text-muted-foreground mt-1">Across workspace</p>
            </div>
            <div className="rounded-xl bg-emerald-100 dark:bg-emerald-500/10 p-3">
              <Building2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pipeline Chart & Stage Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Pipeline Value by Stage</CardTitle>
            <CardDescription>Total deal value across your current sales stages</CardDescription>
          </CardHeader>
          <CardContent>
            {chartData.length === 0 ? (
              <div className="h-[260px] flex items-center justify-center text-sm text-muted-foreground">
                No pipeline data yet.
              </div>
            ) : (
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="stage" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip formatter={(v) => formatCurrency(Number(v))} />
                    <Bar dataKey="value" fill="#10b981" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Stage Breakdown</CardTitle>
            <CardDescription>Distribution of deal value</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {stages.map((stage) => {
              const value = stage.deals.reduce((sum, d) => sum + d.value, 0);
              const pct = totalPipelineValue > 0 ? Math.round((value / totalPipelineValue) * 100) : 0;
              return (
                <div key={stage.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: stage.color }} />
                      {stage.name}
                    </span>
                    <span className="text-muted-foreground">
                      {stage.deals.length} &middot; {formatCurrency(value)}
                    </span>
                  </div>
                  <Progress value={pct} className="h-2" />
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Recent Deals & Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Deals</CardTitle>
              <CardDescription>Latest opportunities in your workspace</CardDescription>
            </div>
            <Link href="/deals" className="text-xs text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {deals.length === 0 ? (
              <p className="text-sm text-muted-foreground">No deals yet.</p>
            ) : (
              deals.slice(0, 5).map((deal) => (
                <div key={deal.id} className="flex items-center justify-between border-b last:border-0 pb-3 last:pb-0">
                  <div>
                    <p className="text-sm font-medium">{deal.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {deal.company?.name || "No company"} &middot; {formatRelativeTime(deal.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">{formatCurrency(deal.value)}</p>
                    <Badge variant="outline" className="text-[10px]">
                      {deal.stage.name}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Open Tasks</CardTitle>
              <CardDescription>Upcoming action items</CardDescription>
            </div>
            <Link href="/tasks" className="text-xs text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {pendingTasks.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                All caught up!
              </div>
            ) : (
              pendingTasks.slice(0, 5).map((task) => (
                <div key={task.id} className="flex items-center justify-between border-b last:border-0 pb-3 last:pb-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-sm font-medium truncate">{task.title}</span>
                  </div>
                  <Badge variant="outline" className="text-[10px] shrink-0">
                    {task.priority}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
