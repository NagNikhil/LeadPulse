import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/api-utils";

const updateDealSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  value: z.coerce.number().min(0).optional(),
  currency: z.string().trim().min(3).max(3).optional(),
  stageId: z.string().trim().optional(),
  pipelineId: z.string().trim().optional(),
  companyId: z.string().trim().optional().nullable().or(z.literal("")),
  expectedCloseDate: z.string().optional().nullable().or(z.literal("")),
  actualCloseDate: z.string().optional().nullable().or(z.literal("")),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireWorkspace();
    if (!ctx.ok) return ctx.response;
    const { id } = await params;

    const deal = await prisma.deal.findFirst({
      where: { id, workspaceId: ctx.workspaceId },
      include: {
        stage: true,
        pipeline: true,
        company: true,
        creator: { select: { id: true, name: true, email: true } },
      },
    });

    if (!deal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    return NextResponse.json({ deal });
  } catch (err) {
    console.error("GET /api/deals/[id] error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireWorkspace();
    if (!ctx.ok) return ctx.response;
    const { id } = await params;

    const existing = await prisma.deal.findFirst({
      where: { id, workspaceId: ctx.workspaceId },
      include: { stage: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = updateDealSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { title, value, currency, stageId, pipelineId, companyId, expectedCloseDate, actualCloseDate, notes } =
      parsed.data;

    let stageName: string | undefined;
    if (stageId) {
      const stage = await prisma.pipelineStage.findFirst({
        where: { id: stageId, pipeline: { workspaceId: ctx.workspaceId } },
      });
      if (!stage) {
        return NextResponse.json({ error: "Stage not found in workspace" }, { status: 400 });
      }
      stageName = stage.name;
    }

    if (pipelineId) {
      const pipeline = await prisma.pipeline.findFirst({
        where: { id: pipelineId, workspaceId: ctx.workspaceId },
      });
      if (!pipeline) {
        return NextResponse.json({ error: "Pipeline not found in workspace" }, { status: 400 });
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

    const isClosingWon = stageName?.toLowerCase().includes("won");
    const isClosingLost = stageName?.toLowerCase().includes("lost");

    const deal = await prisma.$transaction(async (tx) => {
      const updated = await tx.deal.update({
        where: { id },
        data: {
          ...(title !== undefined ? { title } : {}),
          ...(value !== undefined ? { value } : {}),
          ...(currency !== undefined ? { currency } : {}),
          ...(stageId !== undefined ? { stageId } : {}),
          ...(pipelineId !== undefined ? { pipelineId } : {}),
          ...(companyId !== undefined ? { companyId: companyId || null } : {}),
          ...(expectedCloseDate !== undefined
            ? { expectedCloseDate: expectedCloseDate ? new Date(expectedCloseDate) : null }
            : {}),
          ...(actualCloseDate !== undefined
            ? { actualCloseDate: actualCloseDate ? new Date(actualCloseDate) : null }
            : isClosingWon || isClosingLost
            ? { actualCloseDate: new Date(), closerId: ctx.userId }
            : {}),
          ...(notes !== undefined ? { notes } : {}),
        },
        include: {
          stage: true,
          pipeline: true,
          company: true,
          creator: { select: { id: true, name: true, email: true } },
        },
      });

      if (stageId && stageId !== existing.stageId && stageName) {
        await tx.activity.create({
          data: {
            type: "DEAL_STAGE_CHANGED",
            title: `Moved "${updated.title}" to ${stageName}`,
            workspaceId: ctx.workspaceId,
            userId: ctx.userId,
            dealId: updated.id,
          },
        });
      }

      return updated;
    });

    return NextResponse.json({ deal });
  } catch (err) {
    console.error("PATCH /api/deals/[id] error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireWorkspace();
    if (!ctx.ok) return ctx.response;
    const { id } = await params;

    const existing = await prisma.deal.findFirst({
      where: { id, workspaceId: ctx.workspaceId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    await prisma.deal.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/deals/[id] error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
