import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/api-utils";

const contactSchema = z.object({
  firstName: z.string().trim().min(1, "First name required").max(80),
  lastName: z.string().trim().min(1, "Last name required").max(80),
  email: z.string().trim().email("Invalid email").optional().nullable().or(z.literal("")),
  phone: z.string().trim().max(40).optional().nullable(),
  title: z.string().trim().max(100).optional().nullable(),
  companyId: z.string().trim().optional().nullable().or(z.literal("")),
});

export async function GET() {
  try {
    const ctx = await requireWorkspace();
    if (!ctx.ok) return ctx.response;

    const contacts = await prisma.contact.findMany({
      where: { workspaceId: ctx.workspaceId },
      include: { company: true, owner: { select: { id: true, name: true, email: true } }, notes: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ contacts });
  } catch (err) {
    console.error("GET /api/contacts error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireWorkspace();
    if (!ctx.ok) return ctx.response;

    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { firstName, lastName, email, phone, title, companyId } = parsed.data;

    if (companyId) {
      const company = await prisma.company.findFirst({
        where: { id: companyId, workspaceId: ctx.workspaceId },
      });
      if (!company) {
        return NextResponse.json({ error: "Company not found in workspace" }, { status: 400 });
      }
    }

    const contact = await prisma.$transaction(async (tx) => {
      const created = await tx.contact.create({
        data: {
          firstName,
          lastName,
          email: email || null,
          phone: phone || null,
          title: title || null,
          companyId: companyId || null,
          ownerId: ctx.userId,
          workspaceId: ctx.workspaceId,
        },
        include: { company: true, owner: { select: { id: true, name: true, email: true } }, notes: true },
      });

      await tx.activity.create({
        data: {
          type: "CONTACT_CREATED",
          title: `Created contact ${firstName} ${lastName}`,
          workspaceId: ctx.workspaceId,
          userId: ctx.userId,
          contactId: created.id,
        },
      });

      return created;
    });

    return NextResponse.json({ contact }, { status: 201 });
  } catch (err) {
    console.error("POST /api/contacts error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
