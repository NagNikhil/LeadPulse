import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/api-utils";

const noteSchema = z.object({
  content: z.string().trim().min(1, "Note content required").max(5000),
  contactId: z.string().trim().optional().nullable().or(z.literal("")),
});

export async function GET() {
  try {
    const ctx = await requireWorkspace();
    if (!ctx.ok) return ctx.response;

    const notes = await prisma.note.findMany({
      where: { workspaceId: ctx.workspaceId },
      include: { contact: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ notes });
  } catch (err) {
    console.error("GET /api/notes error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireWorkspace();
    if (!ctx.ok) return ctx.response;

    const body = await req.json();
    const parsed = noteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { content, contactId } = parsed.data;

    if (contactId) {
      const contact = await prisma.contact.findFirst({
        where: { id: contactId, workspaceId: ctx.workspaceId },
      });
      if (!contact) {
        return NextResponse.json({ error: "Contact not found in workspace" }, { status: 400 });
      }
    }

    const note = await prisma.note.create({
      data: {
        content,
        contactId: contactId || null,
        workspaceId: ctx.workspaceId,
      },
      include: { contact: true },
    });

    return NextResponse.json({ note }, { status: 201 });
  } catch (err) {
    console.error("POST /api/notes error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
