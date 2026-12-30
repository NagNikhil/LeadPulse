import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/api-utils";

const taskSchema = z.object({
  title: z.string().trim().min(1, "Title required").max(160),
  description: z.string().trim().max(2000).optional().nullable(),
  status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED"]).default("PENDING"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
  dueDate: z.string().optional().nullable().or(z.literal("")),
  dealId: z.string().trim().optional().nullable().or(z.literal("")),
});

export async function GET() {
  try {
    const ctx = await requireWorkspace();
    if (!ctx.ok) return ctx.response;

    const tasks = await prisma.task.findMany({
      where: { workspaceId: ctx.workspaceId },
      include: { assignee: { select: { id: true, name: true, email: true } }, deal: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ tasks });
  } catch (err) {
    console.error("GET /api/tasks error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireWorkspace();
    if (!ctx.ok) return ctx.response;

    const body = await req.json();
    const parsed = taskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { title, description, status, priority, dueDate, dealId } = parsed.data;

    if (dealId) {
      const deal = await prisma.deal.findFirst({
        where: { id: dealId, workspaceId: ctx.workspaceId },
      });
      if (!deal) {
        return NextResponse.json({ error: "Deal not found in workspace" }, { status: 400 });
      }
    }

    const task = await prisma.task.create({
      data: {
        title,
        description: description || null,
        status,
        priority,
        dueDate: dueDate ? new Date(dueDate) : null,
        dealId: dealId || null,
        assigneeId: ctx.userId,
        workspaceId: ctx.workspaceId,
      },
      include: { assignee: { select: { id: true, name: true, email: true } }, deal: true },
    });

    return NextResponse.json({ task }, { status: 201 });
  } catch (err) {
    console.error("POST /api/tasks error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
