import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/api-utils";

const companySchema = z.object({
  name: z.string().trim().min(1, "Company name required").max(120),
  industry: z.string().trim().max(80).optional().nullable(),
  website: z.string().trim().max(200).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  address: z.string().trim().max(250).optional().nullable(),
  size: z.string().trim().max(40).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export async function GET() {
  try {
    const ctx = await requireWorkspace();
    if (!ctx.ok) return ctx.response;

    const companies = await prisma.company.findMany({
      where: { workspaceId: ctx.workspaceId },
      include: { contacts: true, deals: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ companies });
  } catch (err) {
    console.error("GET /api/companies error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireWorkspace();
    if (!ctx.ok) return ctx.response;

    const body = await req.json();
    const parsed = companySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { name, industry, website, phone, address, size, notes } = parsed.data;

    const company = await prisma.company.create({
      data: {
        name,
        industry: industry || null,
        website: website || null,
        phone: phone || null,
        address: address || null,
        size: size || null,
        notes: notes || null,
        workspaceId: ctx.workspaceId,
      },
      include: { contacts: true, deals: true },
    });

    return NextResponse.json({ company }, { status: 201 });
  } catch (err) {
    console.error("POST /api/companies error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
