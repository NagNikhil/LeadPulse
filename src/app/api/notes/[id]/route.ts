import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/api-utils";

const updateNoteSchema = z.object({
  content: z.string().trim().min(1).max(5000).optional(),
  contactId: z.string().trim().optional().nullable().or(z.literal("")),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireWorkspace();
    if (!ctx.ok) return ctx.response;
    const { id } = await params;

    const existing = await prisma.note.findFirst({
      where: { id, workspaceId: ctx.workspaceId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = updateNoteSchema.safeParse(body);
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

    const note = await prisma.note.update({
      where: { id },
      data: {
        ...(content !== undefined ? { content } : {}),
        ...(contactId !== undefined ? { contactId: contactId || null } : {}),
      },
      include: { contact: true },
    });

    return NextResponse.json({ note });
  } catch (err) {
    console.error("PATCH /api/notes/[id] error:", err);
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

    const existing = await prisma.note.findFirst({
      where: { id, workspaceId: ctx.workspaceId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 });
    }

    await prisma.note.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/notes/[id] error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
