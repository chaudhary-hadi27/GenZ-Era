import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { userId, type } = await req.json();
    
    if (!userId || !type) {
      return NextResponse.json({ error: "userId and type required" }, { status: 400 });
    }

    if (type === "pro_unpaid") {
      // In a real app we'd trigger an email or SMS or push notification here.
      // For this implementation, we just mock the success of sending the notification.
      console.log(`[NOTIFICATION] Sent 'Pro Unpaid' warning to user ${userId}`);
    }

    return NextResponse.json({ success: true, message: "Notification sent successfully" });
  } catch (error) {
    console.error("NOTIFICATION_ERROR:", error);
    return NextResponse.json({ error: "Failed to send notification" }, { status: 500 });
  }
}
