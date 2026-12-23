// src/types/next-auth.d.ts
import NextAuth from "next-auth";

declare module "next-auth" {
    interface Session {
        user: {
            id: string;
            name?: string | null;
            email?: string | null;
            image?: string | null;
            role: string;
            isPro: boolean;
            coins: number;
            isActive?: boolean;
        };
    }

    interface User {
        role?: string;
        isPro?: boolean;
        coins?: number;
        isActive?: boolean;
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        id?: string;
        role?: string;
        isPro?: boolean;
        coins?: number;
        isActive?: boolean;
    }
}