import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface User {
    workspaceId?: string | null;
    workspaceSlug?: string | null;
    workspaceName?: string | null;
  }

  interface Session {
    user: {
      id: string;
      email: string;
      name?: string | null;
      image?: string | null;
      workspaceId: string | null;
      workspaceSlug: string | null;
      workspaceName: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    workspaceId?: string | null;
    workspaceSlug?: string | null;
    workspaceName?: string | null;
  }
}
