import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/api-utils";

const updateContactSchema = z.object({
  firstName: z.string().trim().min(1).max(80).optional(),
  lastName: z.string().trim().min(1).max(80).optional(),
  email: z.string().trim().email("Invalid email").optional().nullable().or(z.literal("")),
  phone: z.string().trim().max(40).optional().nullable(),
  title: z.string().trim().max(100).optional().nullable(),
  companyId: z.string().trim().optional().nullable().or(z.literal("")),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireWorkspace();
    if (!ctx.ok) return ctx.response;
    const { id } = await params;

    const contact = await prisma.contact.findFirst({
      where: { id, workspaceId: ctx.workspaceId },
      include: { company: true, owner: { select: { id: true, name: true, email: true } }, notes: true },
    });

    if (!contact) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 });
    }

    return NextResponse.json({ contact });
  } catch (err) {
    console.error("GET /api/contacts/[id] error:", err);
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

    const existing = await prisma.contact.findFirst({
      where: { id, workspaceId: ctx.workspaceId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = updateContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const data = { ...parsed.data };
    if (data.email === "") data.email = null;
    if (data.companyId === "") data.companyId = null;

    if (data.companyId) {
      const company = await prisma.company.findFirst({
        where: { id: data.companyId, workspaceId: ctx.workspaceId },
      });
      if (!company) {
        return NextResponse.json({ error: "Company not found in workspace" }, { status: 400 });
      }
    }

    const contact = await prisma.contact.update({
      where: { id },
      data,
      include: { company: true, owner: { select: { id: true, name: true, email: true } }, notes: true },
    });

    return NextResponse.json({ contact });
  } catch (err) {
    console.error("PATCH /api/contacts/[id] error:", err);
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

    const existing = await prisma.contact.findFirst({
      where: { id, workspaceId: ctx.workspaceId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 });
    }

    await prisma.contact.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/contacts/[id] error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
