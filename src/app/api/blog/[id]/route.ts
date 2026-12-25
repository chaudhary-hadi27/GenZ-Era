import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { deleteBlogPost, upsertBlogPost } from "@/lib/db/queries";
import { slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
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
      id,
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
    console.error("[Blog PATCH]", error);
    return NextResponse.json({ error: "Failed to update blog post" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    await deleteBlogPost(id);
    revalidatePath("/blog");
    revalidatePath("/admin/blog");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Blog DELETE]", error);
    return NextResponse.json({ error: "Failed to delete blog post" }, { status: 500 });
  }
}
