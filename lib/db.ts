import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "bookings.db");

const globalForDb = globalThis as unknown as { __db?: Database.Database };

type SeedBooking = { class_id: string; user_id: string; status: "booked" | "waitlisted" };

const SEED_BOOKINGS: SeedBooking[] = [
  { class_id: "pilates-core",  user_id: "u_alex",   status: "booked" },
  { class_id: "pilates-core",  user_id: "u_jordan",  status: "waitlisted" },
  { class_id: "sunrise-flow",  user_id: "u_alex",   status: "booked" },
  { class_id: "sunrise-flow",  user_id: "u_jordan",  status: "booked" },
];

function getDb(): Database.Database {
  if (!globalForDb.__db) {
    const db = new Database(DB_PATH);
    db.exec(`
      CREATE TABLE IF NOT EXISTS bookings (
        class_id   TEXT    NOT NULL,
        user_id    TEXT    NOT NULL,
        status     TEXT    NOT NULL CHECK(status IN ('booked', 'waitlisted')),
        created_at INTEGER NOT NULL DEFAULT (unixepoch()),
        PRIMARY KEY (class_id, user_id)
      )
    `);

    const isEmpty = (db.prepare("SELECT COUNT(*) as count FROM bookings").get() as { count: number }).count === 0;
    if (isEmpty) {
      const insert = db.prepare("INSERT INTO bookings (class_id, user_id, status) VALUES (?, ?, ?)");
      const insertMany = db.transaction((rows: SeedBooking[]) => {
        for (const row of rows) insert.run(row.class_id, row.user_id, row.status);
      });
      insertMany(SEED_BOOKINGS);
      console.log("[db] seeded", SEED_BOOKINGS.length, "bookings");
    }

    globalForDb.__db = db;
  }
  return globalForDb.__db;
}

export type BookingRow = {
  class_id: string;
  user_id: string;
  status: "booked" | "waitlisted";
  created_at: number;
};

export function getBookingsForClass(classId: string): BookingRow[] {
  return getDb()
    .prepare("SELECT * FROM bookings WHERE class_id = ? ORDER BY created_at ASC")
    .all(classId) as BookingRow[];
}

export function getBookingsForUser(userId: string): BookingRow[] {
  return getDb()
    .prepare("SELECT * FROM bookings WHERE user_id = ? ORDER BY created_at ASC")
    .all(userId) as BookingRow[];
}

export function insertBooking(classId: string, userId: string, status: "booked" | "waitlisted"): void {
  getDb()
    .prepare("INSERT INTO bookings (class_id, user_id, status) VALUES (?, ?, ?)")
    .run(classId, userId, status);
}

export function deleteBooking(classId: string, userId: string): void {
  getDb()
    .prepare("DELETE FROM bookings WHERE class_id = ? AND user_id = ?")
    .run(classId, userId);
}

export function promoteFromWaitlist(classId: string): string | null {
  const row = getDb()
    .prepare("SELECT user_id FROM bookings WHERE class_id = ? AND status = 'waitlisted' ORDER BY created_at ASC LIMIT 1")
    .get(classId) as { user_id: string } | undefined;

  if (!row) return null;

  getDb()
    .prepare("UPDATE bookings SET status = 'booked' WHERE class_id = ? AND user_id = ?")
    .run(classId, row.user_id);

  return row.user_id;
}
