import type { ClassItem, ClassSeed } from "../types";
import { seedClasses } from "../data";
import {
  getBookingsForClass,
  insertBooking,
  deleteBooking,
  promoteFromWaitlist,
} from "./db";

function hydrateClass(cls: ClassSeed): ClassItem {
  const rows = getBookingsForClass(cls.id);
  return {
    ...cls,
    bookedUserIds: rows.filter((r) => r.status === "booked").map((r) => r.user_id),
    waitlistUserIds: rows.filter((r) => r.status === "waitlisted").map((r) => r.user_id),
  };
}

export function getClasses(): ClassItem[] {
  return seedClasses().map(hydrateClass);
}

export function bookClass(classId: string, userId: string): ClassItem | { error: string } | null {
  const cls = getClasses().find((c) => c.id === classId);
  if (!cls) return null;

  if (cls.bookedUserIds.includes(userId)) return { error: "already_booked" };
  if (cls.waitlistUserIds.includes(userId)) return { error: "already_waitlisted" };

  const isFull = cls.bookedUserIds.length >= cls.capacity;
  const status = isFull ? "waitlisted" : "booked";

  insertBooking(classId, userId, status);
  console.log(`[${status}]`, classId, "user:", userId);

  return hydrateClass(cls);
}

export function cancelBooking(classId: string, userId: string): ClassItem | null {
  const cls = getClasses().find((c) => c.id === classId);
  if (!cls) return null;

  const wasBooked = cls.bookedUserIds.includes(userId);

  deleteBooking(classId, userId);

  if (wasBooked) {
    const promoted = promoteFromWaitlist(classId);
    if (promoted) console.log("[promote]", classId, "user:", promoted, "off waitlist");
    console.log("[cancel]", classId, "user:", userId);
  } else {
    console.log("[leave waitlist]", classId, "user:", userId);
  }

  return hydrateClass(cls);
}
