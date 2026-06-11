import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAllBlogPosts, getPublishedBlogPosts, upsertBlogPost } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

// GET public or admin blog posts
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    // @ts-expect-error
    const isAdmin = session?.user?.role === "admin";
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (isAdmin && typeof id === "string" && !id) {
       // admin getting all posts
       const posts = await getAllBlogPosts();
       return NextResponse.json({ posts });
    }

    const limit = parseInt(searchParams.get("limit") || "10", 10);
    const offset = parseInt(searchParams.get("offset") || "0", 10);

    const posts = await getPublishedBlogPosts(limit, offset);
    return NextResponse.json({ posts });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to fetch blog posts" }, { status: 500 });
  }
}

// POST admin only
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const result = await upsertBlogPost(body);
    return NextResponse.json({ post: result[0] });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to create blog post" }, { status: 500 });
  }
}
