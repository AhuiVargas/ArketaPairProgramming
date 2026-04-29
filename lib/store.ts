import type { ClassItem } from "../types";
import { seedClasses } from "../data";

type Store = {
  classes: ClassItem[];
};

const globalForStore = globalThis as unknown as { __bookingStore?: Store };

function getStore(): Store {
  if (!globalForStore.__bookingStore) {
    globalForStore.__bookingStore = { classes: seedClasses() };
  }
  return globalForStore.__bookingStore;
}

export function getClasses(): ClassItem[] {
  return getStore().classes;
}

export function bookClass(classId: string, userId: string): ClassItem | { error: string } | null {
  const store = getStore();
  const cls = store.classes.find((c) => c.id === classId);
  if (!cls) return null;

  if (cls.bookedUserIds.includes(userId)) return { error: "already_booked" };
  if (cls.waitlistUserIds.includes(userId)) return { error: "already_waitlisted" };

  if (cls.bookedUserIds.length >= cls.capacity) {
    cls.waitlistUserIds.push(userId);
    console.log("[waitlist]", classId, "user:", userId, "→ position", cls.waitlistUserIds.length);
  } else {
    cls.bookedUserIds.push(userId);
    console.log("[book]", classId, "user:", userId, "→", cls.bookedUserIds.length, "of", cls.capacity);
  }

  return cls;
}

export function cancelBooking(classId: string, userId: string): ClassItem | null {
  const store = getStore();
  const cls = store.classes.find((c) => c.id === classId);
  if (!cls) return null;

  if (cls.bookedUserIds.includes(userId)) {
    cls.bookedUserIds = cls.bookedUserIds.filter((id) => id !== userId);
    const promoted = cls.waitlistUserIds.shift();
    if (promoted) {
      cls.bookedUserIds.push(promoted);
      console.log("[promote]", classId, "user:", promoted, "off waitlist");
    }
    console.log("[cancel]", classId, "user:", userId, "→", cls.bookedUserIds.length, "of", cls.capacity);
  } else {
    cls.waitlistUserIds = cls.waitlistUserIds.filter((id) => id !== userId);
    console.log("[leave waitlist]", classId, "user:", userId);
  }

  return cls;
}
