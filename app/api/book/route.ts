import { NextResponse } from "next/server";
import { bookClass, getClasses } from "@/lib/store";

export async function POST(req: Request) {
  const body = await req.json();
  const { classId, userId } = body;

  if (!classId || !userId) {
    return NextResponse.json({ error: "classId and userId are required" }, { status: 400 });
  }

  const cls = getClasses().find((c) => c.id === classId);
  if (!cls) {
    return NextResponse.json({ error: "Class not found" }, { status: 404 });
  }

  const result = bookClass(classId, userId);

  if (result && "error" in result) {
    const status = result.error === "already_booked" || result.error === "already_waitlisted" ? 409 : 400;
    return NextResponse.json({ error: result.error }, { status });
  }

  const waitlisted = result?.waitlistUserIds.includes(userId) ?? false;
  return NextResponse.json({ class: result, waitlisted });
}
