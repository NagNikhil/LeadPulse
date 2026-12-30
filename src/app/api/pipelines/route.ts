import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DEFAULT_PIPELINE_STAGES, requireWorkspace } from "@/lib/api-utils";

export async function GET() {
  try {
    const ctx = await requireWorkspace();
    if (!ctx.ok) return ctx.response;

    let pipelines = await prisma.pipeline.findMany({
      where: { workspaceId: ctx.workspaceId },
      include: {
        stages: {
          orderBy: { position: "asc" },
          include: {
            deals: {
              include: { company: true },
              orderBy: { createdAt: "desc" },
            },
          },
        },
      },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    });

    if (pipelines.length === 0) {
      const created = await prisma.$transaction(async (tx) => {
        const p = await tx.pipeline.create({
          data: {
            name: "Sales Pipeline",
            isDefault: true,
            workspaceId: ctx.workspaceId,
          },
        });
        await tx.pipelineStage.createMany({
          data: DEFAULT_PIPELINE_STAGES.map((stage) => ({
            ...stage,
            pipelineId: p.id,
          })),
        });
        return p;
      });

      pipelines = await prisma.pipeline.findMany({
        where: { id: created.id },
        include: {
          stages: {
            orderBy: { position: "asc" },
            include: {
              deals: {
                include: { company: true },
                orderBy: { createdAt: "desc" },
              },
            },
          },
        },
      });
    }

    return NextResponse.json({ pipelines });
  } catch (err) {
    console.error("GET /api/pipelines error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
