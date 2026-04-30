import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";

// Use an isolated in-memory DB per test run
let db: Database.Database;

beforeEach(() => {
  db = new Database(":memory:");
  db.exec(`
    CREATE TABLE bookings (
      class_id   TEXT    NOT NULL,
      user_id    TEXT    NOT NULL,
      status     TEXT    NOT NULL CHECK(status IN ('booked', 'waitlisted')),
      created_at INTEGER NOT NULL DEFAULT (unixepoch()),
      PRIMARY KEY (class_id, user_id)
    )
  `);
});

function getBookings(classId: string) {
  return db.prepare("SELECT * FROM bookings WHERE class_id = ? ORDER BY created_at ASC").all(classId) as {
    class_id: string;
    user_id: string;
    status: string;
  }[];
}

function book(classId: string, userId: string, capacity: number): "booked" | "waitlisted" | "already_booked" | "already_waitlisted" {
  const rows = getBookings(classId);
  const booked = rows.filter((r) => r.status === "booked").map((r) => r.user_id);
  const waitlisted = rows.filter((r) => r.status === "waitlisted").map((r) => r.user_id);

  if (booked.includes(userId)) return "already_booked";
  if (waitlisted.includes(userId)) return "already_waitlisted";

  const status = booked.length >= capacity ? "waitlisted" : "booked";
  db.prepare("INSERT INTO bookings (class_id, user_id, status) VALUES (?, ?, ?)").run(classId, userId, status);
  return status;
}

function cancel(classId: string, userId: string): void {
  const rows = getBookings(classId);
  const wasBooked = rows.some((r) => r.user_id === userId && r.status === "booked");

  db.prepare("DELETE FROM bookings WHERE class_id = ? AND user_id = ?").run(classId, userId);

  if (wasBooked) {
    const next = db
      .prepare("SELECT user_id FROM bookings WHERE class_id = ? AND status = 'waitlisted' ORDER BY created_at ASC LIMIT 1")
      .get(classId) as { user_id: string } | undefined;

    if (next) {
      db.prepare("UPDATE bookings SET status = 'booked' WHERE class_id = ? AND user_id = ?").run(classId, next.user_id);
    }
  }
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe("per-user booking", () => {
  it("books different users independently", () => {
    book("yoga", "u_alex", 10);
    book("yoga", "u_jordan", 10);

    const rows = getBookings("yoga");
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r.user_id)).toContain("u_alex");
    expect(rows.map((r) => r.user_id)).toContain("u_jordan");
    expect(rows.every((r) => r.status === "booked")).toBe(true);
  });

  it("rejects double-booking the same class by the same user", () => {
    book("yoga", "u_alex", 10);
    const result = book("yoga", "u_alex", 10);

    expect(result).toBe("already_booked");
    expect(getBookings("yoga")).toHaveLength(1);
  });

  it("sends user to waitlist when class is full", () => {
    book("pilates", "u_alex", 1);
    const result = book("pilates", "u_jordan", 1);

    expect(result).toBe("waitlisted");

    const rows = getBookings("pilates");
    expect(rows.find((r) => r.user_id === "u_alex")?.status).toBe("booked");
    expect(rows.find((r) => r.user_id === "u_jordan")?.status).toBe("waitlisted");
  });

  it("promotes first waitlisted user when a booking is cancelled", () => {
    book("pilates", "u_alex", 1);
    book("pilates", "u_jordan", 1);
    book("pilates", "u_sam", 1);

    cancel("pilates", "u_alex");

    const rows = getBookings("pilates");
    expect(rows.find((r) => r.user_id === "u_jordan")?.status).toBe("booked");
    expect(rows.find((r) => r.user_id === "u_sam")?.status).toBe("waitlisted");
  });

  it("removing from waitlist does not promote anyone", () => {
    book("pilates", "u_alex", 1);
    book("pilates", "u_jordan", 1);

    cancel("pilates", "u_jordan");

    const rows = getBookings("pilates");
    expect(rows).toHaveLength(1);
    expect(rows[0].user_id).toBe("u_alex");
    expect(rows[0].status).toBe("booked");
  });
});
