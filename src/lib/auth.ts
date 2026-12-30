import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

export const {
  handlers,
  signIn,
  signOut,
  auth,
} = NextAuth({
  trustHost: true,
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: String(credentials.email).toLowerCase().trim() },
        });

        if (!user) return null;

        const isValid = await bcrypt.compare(
          String(credentials.password),
          user.passwordHash
        );

        if (!isValid) return null;

        const membership = await prisma.workspaceMember.findFirst({
          where: { userId: user.id },
          include: { workspace: true },
          orderBy: { createdAt: "asc" },
        });

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.avatarUrl,
          workspaceId: membership?.workspaceId ?? null,
          workspaceSlug: membership?.workspace?.slug ?? null,
          workspaceName: membership?.workspace?.name ?? null,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.userId = user.id as string;
        token.workspaceId = user.workspaceId ?? null;
        token.workspaceSlug = user.workspaceSlug ?? null;
        token.workspaceName = user.workspaceName ?? null;
      }

      if (trigger === "update" && session) {
        if (typeof session.name === "string") {
          token.name = session.name;
        }
        if (session.workspaceId !== undefined) {
          token.workspaceId = session.workspaceId;
        }
        if (session.workspaceSlug !== undefined) {
          token.workspaceSlug = session.workspaceSlug;
        }
        if (session.workspaceName !== undefined) {
          token.workspaceName = session.workspaceName;
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token.userId as string) || "";
        session.user.workspaceId = (token.workspaceId as string | null) ?? null;
        session.user.workspaceSlug = (token.workspaceSlug as string | null) ?? null;
        session.user.workspaceName = (token.workspaceName as string | null) ?? null;
      }
      return session;
    },
  },
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/login",
    error: "/auth/error",
  },
  session: {
    strategy: "jwt",
  },
});
