import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { getAllBlogPosts, getPublishedBlogPosts, upsertBlogPost } from "@/lib/db/queries";
import { slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

// GET public or admin blog posts
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const isAdmin = session?.user?.role === "admin";
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (isAdmin && typeof id === "string" && !id) {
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
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = String(body.title ?? "").trim();
    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const rawSlug = String(body.slug ?? "").trim();
    const slug = slugify(rawSlug || title) || `post-${Date.now()}`;
    const isPublished = Boolean(body.isPublished);
    const publishedAt = isPublished
      ? body.publishedAt
        ? new Date(body.publishedAt)
        : new Date()
      : null;

    const result = await upsertBlogPost({
      title,
      slug,
      excerpt: body.excerpt ? String(body.excerpt).trim() : null,
      content: String(body.content ?? ""),
      coverImageUrl: body.coverImageUrl ? String(body.coverImageUrl).trim() : null,
      authorName: String(body.authorName ?? "").trim() || "Store Editorial",
      isPublished,
      publishedAt,
    });

    revalidatePath("/blog");
    revalidatePath(`/blog/${slug}`);
    revalidatePath("/admin/blog");
    return NextResponse.json({ post: result[0] });
  } catch (error) {
    console.error("[Blog POST]", error);
    return NextResponse.json({ error: "Failed to create blog post" }, { status: 500 });
  }
}
