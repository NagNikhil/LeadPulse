import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const DEFAULT_PIPELINE_STAGES = [
  { name: "Lead", position: 0, color: "#64748b" },
  { name: "Contacted", position: 1, color: "#3b82f6" },
  { name: "Qualified", position: 2, color: "#6366f1" },
  { name: "Proposal", position: 3, color: "#8b5cf6" },
  { name: "Negotiation", position: 4, color: "#f59e0b" },
  { name: "Closed Won", position: 5, color: "#10b981" },
  { name: "Closed Lost", position: 6, color: "#ef4444" },
];

export type AuthContext =
  | {
      ok: true;
      userId: string;
      workspaceId: string;
      role: string;
    }
  | {
      ok: false;
      response: NextResponse;
    };

export async function requireAuth(): Promise<
  | { ok: true; userId: string; workspaceId: string | null }
  | { ok: false; response: NextResponse }
> {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  return {
    ok: true,
    userId: session.user.id,
    workspaceId: session.user.workspaceId ?? null,
  };
}

export async function requireWorkspace(): Promise<AuthContext> {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult;

  const { userId, workspaceId: sessionWorkspaceId } = authResult;

  let membership = sessionWorkspaceId
    ? await prisma.workspaceMember.findUnique({
        where: {
          userId_workspaceId: {
            userId,
            workspaceId: sessionWorkspaceId,
          },
        },
      })
    : null;

  if (!membership) {
    membership = await prisma.workspaceMember.findFirst({
      where: { userId },
      orderBy: { createdAt: "asc" },
    });
  }

  if (!membership) {
    return {
      ok: false,
      response: NextResponse.json({ error: "No workspace found" }, { status: 400 }),
    };
  }

  return {
    ok: true,
    userId,
    workspaceId: membership.workspaceId,
    role: membership.role,
  };
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
