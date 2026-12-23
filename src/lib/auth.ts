import NextAuth, { type NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { getUserByEmail } from "@/lib/db/queries";
import { users, accounts, sessions, verificationTokens } from "@/lib/db/schema";

export const authOptions: NextAuthOptions = {
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    // @ts-expect-error - DrizzleAdapter expects sessionToken to be PK
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),

  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),



    CredentialsProvider({
      name: "Email & Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await getUserByEmail(credentials.email);
        if (!user || !user.passwordHash) return null;

        const valid = await bcrypt.compare(
          credentials.password,
          user.passwordHash
        );
        if (!valid) return null;
        if (!user.isActive) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role,
          isPro: user.isPro,
          coins: user.coins,
        };
      },
    }),
  ],

  session: { strategy: "jwt" },

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role ?? "customer";
        token.isActive = true;
      }

      // Always reload role, active status, coins, and Pro status from DB;
      // never merge client-supplied session fields into the JWT.
      if (token.id) {
        try {
          const { db } = await import("@/lib/db");
          const { users } = await import("@/lib/db/schema");
          const { eq } = await import("drizzle-orm");
          const [dbUser] = await db
            .select({
              role: users.role,
              isActive: users.isActive,
              coins: users.coins,
              isPro: users.isPro,
            })
            .from(users)
            .where(eq(users.id, token.id as string))
            .limit(1);

          if (!dbUser || !dbUser.isActive) {
            token.isActive = false;
            token.role = "customer";
            token.coins = 0;
            token.isPro = false;
          } else {
            token.isActive = true;
            token.role = dbUser.role ?? "customer";
            token.coins = dbUser.coins || 0;
            token.isPro = dbUser.isPro || false;
          }
        } catch {
          // Silent fallback
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (token && session.user) {
        const active = token.isActive !== false;
        session.user.id = active ? (token.id as string) : "";
        session.user.role = active ? (token.role as string) : "";
        session.user.isPro = active ? Boolean(token.isPro) : false;
        session.user.coins = active ? Number(token.coins ?? 0) : 0;
        session.user.isActive = active;
      }
      return session;
    },
  },

  pages: {
    signIn: "/auth/login",
    error: "/auth/login",
  },

  events: {
    // Award 100 welcome coins on first sign-in
    async signIn({ user, isNewUser }) {
      if (isNewUser && user.id) {
        const { addCoins } = await import("@/lib/db/queries");
        await addCoins(user.id, 100, "welcome_bonus");
      }
    },
  },
};

export default NextAuth(authOptions);
