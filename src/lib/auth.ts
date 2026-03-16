import NextAuth, { type NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import FacebookProvider from "next-auth/providers/facebook";
import CredentialsProvider from "next-auth/providers/credentials";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { getUserByEmail } from "@/lib/db/queries";
import { users, accounts, sessions, verificationTokens } from "@/lib/db/schema";

export const authOptions: NextAuthOptions = {
  // @ts-expect-error – DrizzleAdapter types slightly differ between auth libs
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),

  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),

    FacebookProvider({
      clientId: process.env.FACEBOOK_CLIENT_ID!,
      clientSecret: process.env.FACEBOOK_CLIENT_SECRET!,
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
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        // @ts-expect-error – custom fields
        token.role = user.role ?? "customer";
        // @ts-expect-error
        token.isPro = user.isPro ?? false;
        // @ts-expect-error
        token.coins = user.coins ?? 0;
      }
      // Allow client-side session update (e.g. after earning coins)
      if (trigger === "update" && session) {
        token = { ...token, ...session };
      }
      return token;
    },

    async session({ session, token }) {
      if (token && session.user) {
        // @ts-expect-error – extend session type
        session.user.id = token.id as string;
        // @ts-expect-error
        session.user.role = token.role as string;
        // @ts-expect-error
        session.user.isPro = token.isPro as boolean;
        // @ts-expect-error
        session.user.coins = token.coins as number;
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
