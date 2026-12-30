import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { DEFAULT_PIPELINE_STAGES, requireAuth, slugify } from "@/lib/api-utils";

const createWorkspaceSchema = z.object({
  name: z.string().trim().min(1, "Workspace name required").max(100),
});

export async function GET() {
  try {
    const authResult = await requireAuth();
    if (!authResult.ok) return authResult.response;

    const memberships = await prisma.workspaceMember.findMany({
      where: { userId: authResult.userId },
      include: { workspace: true },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({
      workspaces: memberships.map((m) => ({
        ...m.workspace,
        role: m.role,
      })),
    });
  } catch (err) {
    console.error("GET /api/workspaces error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authResult = await requireAuth();
    if (!authResult.ok) return authResult.response;

    const body = await req.json();
    const parsed = createWorkspaceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { name } = parsed.data;
    const baseSlug = slugify(name) || "workspace";
    const existing = await prisma.workspace.findUnique({ where: { slug: baseSlug } });
    const finalSlug = existing ? `${baseSlug}-${Date.now()}` : baseSlug;

    const workspace = await prisma.$transaction(async (tx) => {
      const ws = await tx.workspace.create({
        data: {
          name,
          slug: finalSlug,
          ownerId: authResult.userId,
        },
      });

      await tx.workspaceMember.create({
        data: {
          userId: authResult.userId,
          workspaceId: ws.id,
          role: "OWNER",
        },
      });

      await tx.subscription.create({
        data: {
          workspaceId: ws.id,
          plan: "FREE",
          status: "ACTIVE",
        },
      });

      const pipeline = await tx.pipeline.create({
        data: {
          name: "Sales Pipeline",
          isDefault: true,
          workspaceId: ws.id,
        },
      });

      await tx.pipelineStage.createMany({
        data: DEFAULT_PIPELINE_STAGES.map((stage) => ({
          ...stage,
          pipelineId: pipeline.id,
        })),
      });

      return ws;
    });

    return NextResponse.json({ workspace }, { status: 201 });
  } catch (err) {
    console.error("POST /api/workspaces error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
