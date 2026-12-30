import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/api-utils";

const dealSchema = z.object({
  title: z.string().trim().min(1, "Title required").max(160),
  value: z.coerce.number().min(0).default(0),
  currency: z.string().trim().min(3).max(3).default("USD"),
  stageId: z.string().trim().optional().nullable(),
  pipelineId: z.string().trim().optional().nullable(),
  companyId: z.string().trim().optional().nullable().or(z.literal("")),
  leadId: z.string().trim().optional().nullable().or(z.literal("")),
  expectedCloseDate: z.string().optional().nullable().or(z.literal("")),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export async function GET() {
  try {
    const ctx = await requireWorkspace();
    if (!ctx.ok) return ctx.response;

    const deals = await prisma.deal.findMany({
      where: { workspaceId: ctx.workspaceId },
      include: {
        stage: true,
        pipeline: true,
        company: true,
        creator: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ deals });
  } catch (err) {
    console.error("GET /api/deals error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireWorkspace();
    if (!ctx.ok) return ctx.response;

    const body = await req.json();
    const parsed = dealSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { title, value, currency, companyId, leadId, expectedCloseDate, notes } = parsed.data;
    let { pipelineId, stageId } = parsed.data;

    if (!pipelineId) {
      const defaultPipeline = await prisma.pipeline.findFirst({
        where: { workspaceId: ctx.workspaceId },
        orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      });
      if (!defaultPipeline) {
        return NextResponse.json({ error: "No pipeline found for workspace" }, { status: 400 });
      }
      pipelineId = defaultPipeline.id;
    } else {
      const pipeline = await prisma.pipeline.findFirst({
        where: { id: pipelineId, workspaceId: ctx.workspaceId },
      });
      if (!pipeline) {
        return NextResponse.json({ error: "Pipeline not found in workspace" }, { status: 400 });
      }
    }

    if (!stageId) {
      const firstStage = await prisma.pipelineStage.findFirst({
        where: { pipelineId },
        orderBy: { position: "asc" },
      });
      if (!firstStage) {
        return NextResponse.json({ error: "No stages found in pipeline" }, { status: 400 });
      }
      stageId = firstStage.id;
    } else {
      const stage = await prisma.pipelineStage.findFirst({
        where: { id: stageId, pipelineId, pipeline: { workspaceId: ctx.workspaceId } },
      });
      if (!stage) {
        return NextResponse.json({ error: "Stage not found in pipeline" }, { status: 400 });
      }
    }

    if (companyId) {
      const company = await prisma.company.findFirst({
        where: { id: companyId, workspaceId: ctx.workspaceId },
      });
      if (!company) {
        return NextResponse.json({ error: "Company not found in workspace" }, { status: 400 });
      }
    }

    if (leadId) {
      const lead = await prisma.lead.findFirst({
        where: { id: leadId, workspaceId: ctx.workspaceId },
      });
      if (!lead) {
        return NextResponse.json({ error: "Lead not found in workspace" }, { status: 400 });
      }
    }

    const deal = await prisma.$transaction(async (tx) => {
      const created = await tx.deal.create({
        data: {
          title,
          value,
          currency,
          stageId,
          pipelineId,
          companyId: companyId || null,
          leadId: leadId || null,
          expectedCloseDate: expectedCloseDate ? new Date(expectedCloseDate) : null,
          notes: notes || null,
          creatorId: ctx.userId,
          workspaceId: ctx.workspaceId,
        },
        include: {
          stage: true,
          pipeline: true,
          company: true,
          creator: { select: { id: true, name: true, email: true } },
        },
      });

      await tx.activity.create({
        data: {
          type: "DEAL_CREATED",
          title: `Created deal: ${title}`,
          description: `Value: $${value.toLocaleString()}`,
          workspaceId: ctx.workspaceId,
          userId: ctx.userId,
          dealId: created.id,
        },
      });

      return created;
    });

    return NextResponse.json({ deal }, { status: 201 });
  } catch (err) {
    console.error("POST /api/deals error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
