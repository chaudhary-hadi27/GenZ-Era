import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cancelOrder, updateOrderStatus, getOrderWithItems } from "@/lib/db/queries";

// GET /api/orders/[id] — get order details (user must own it or be admin)
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  // @ts-expect-error – custom fields
  const userId = session?.user?.id as string | undefined;
  // @ts-expect-error
  const isAdmin = session?.user?.role === "admin";

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  try {
    const order = await getOrderWithItems(id);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    // Must be owner or admin
    if (!isAdmin && order.userId !== userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }
    return NextResponse.json({ order });
  } catch (e) {
    return NextResponse.json({ error: "Failed to fetch order" }, { status: 500 });
  }
}

// PATCH /api/orders/[id] — update order status (admin) or cancel (user)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  // @ts-expect-error – custom fields
  const userId = session?.user?.id as string | undefined;
  // @ts-expect-error
  const isAdmin = session?.user?.role === "admin";

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  try {
    const body = await req.json();

    // User cancel request
    if (body.action === "cancel") {
      const result = await cancelOrder(id, userId);
      if ("error" in result) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }
      revalidatePath("/", "layout");
      return NextResponse.json({ success: true });
    }

    // Admin status update
    if (isAdmin) {
      const updated = await updateOrderStatus(id, {
        status: body.status,
        trackingNumber: body.trackingNumber,
        isPaid: body.isPaid,
        adminNotes: body.adminNotes,
      });
      revalidatePath("/", "layout");
      return NextResponse.json({ order: updated });
    }

    return NextResponse.json({ error: "Unauthorized action" }, { status: 403 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  try {
    await db.update(orders).set({ deletedAt: new Date() }).where(eq(orders.id, id));
    revalidatePath("/", "layout");
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: "Failed to delete order" }, { status: 500 });
  }
}
