"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { TrendingUp, DollarSign, Target, Award } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

interface Deal {
  id: string;
  title: string;
  value: number;
  stage: { name: string; color: string };
}

interface Stage {
  id: string;
  name: string;
  color: string;
  deals: { value: number }[];
}

export default function AnalyticsPage() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [stages, setStages] = useState<Stage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/deals").then((r) => (r.ok ? r.json() : { deals: [] })),
      fetch("/api/pipelines").then((r) => (r.ok ? r.json() : { pipelines: [] })),
    ])
      .then(([dealsData, pipelinesData]) => {
        setDeals(dealsData.deals || []);
        setStages(pipelinesData.pipelines?.[0]?.stages || []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-sm text-muted-foreground">Loading analytics...</div>;
  }

  const totalValue = deals.reduce((s, d) => s + d.value, 0);
  const wonDeals = deals.filter((d) => d.stage.name.toLowerCase().includes("won"));
  const lostDeals = deals.filter((d) => d.stage.name.toLowerCase().includes("lost"));
  const wonValue = wonDeals.reduce((s, d) => s + d.value, 0);
  const closedCount = wonDeals.length + lostDeals.length;
  const winRate = closedCount > 0 ? Math.round((wonDeals.length / closedCount) * 100) : 0;
  const avgDealSize = deals.length > 0 ? totalValue / deals.length : 0;

  const funnelData = stages.map((stage) => ({
    stage: stage.name,
    count: stage.deals.length,
    value: stage.deals.reduce((s, d) => s + d.value, 0),
    color: stage.color,
  }));

  const pieData = funnelData.filter((d) => d.count > 0);
  const topDeals = [...deals].sort((a, b) => b.value - a.value).slice(0, 5);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
        <p className="text-muted-foreground">Real-time metrics computed from your workspace deals</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Total Pipeline</p>
              <p className="text-2xl font-bold mt-1">{formatCurrency(totalValue)}</p>
            </div>
            <DollarSign className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Won Revenue</p>
              <p className="text-2xl font-bold mt-1">{formatCurrency(wonValue)}</p>
            </div>
            <Award className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Win Rate</p>
              <p className="text-2xl font-bold mt-1">{winRate}%</p>
            </div>
            <TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Avg Deal Size</p>
              <p className="text-2xl font-bold mt-1">{formatCurrency(avgDealSize)}</p>
            </div>
            <Target className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Pipeline Funnel (Value)</CardTitle>
            <CardDescription>Total value of deals per stage</CardDescription>
          </CardHeader>
          <CardContent>
            {funnelData.length === 0 ? (
              <div className="h-[280px] flex items-center justify-center text-sm text-muted-foreground">
                No pipeline data yet.
              </div>
            ) : (
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={funnelData}>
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
            <CardTitle>Deal Distribution</CardTitle>
            <CardDescription>Deal count by stage</CardDescription>
          </CardHeader>
          <CardContent>
            {pieData.length === 0 ? (
              <div className="h-[280px] flex items-center justify-center text-sm text-muted-foreground">
                No deals yet.
              </div>
            ) : (
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="count"
                      nameKey="stage"
                      cx="50%"
                      cy="50%"
                      outerRadius={95}
                      label
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.stage} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Top Deals</CardTitle>
          <CardDescription>Highest value opportunities in your workspace</CardDescription>
        </CardHeader>
        <CardContent>
          {topDeals.length === 0 ? (
            <p className="text-sm text-muted-foreground">No deals yet.</p>
          ) : (
            <div className="divide-y">
              {topDeals.map((deal) => (
                <div key={deal.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-medium">{deal.title}</p>
                    <p className="text-xs text-muted-foreground">{deal.stage.name}</p>
                  </div>
                  <p className="text-sm font-semibold">{formatCurrency(deal.value)}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
