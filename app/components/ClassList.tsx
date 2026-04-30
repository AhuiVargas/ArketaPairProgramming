"use client";

import { useEffect, useState } from "react";
import type { ClassItem, MockUser } from "@/types";
import { fetchClasses } from "@/lib/api";
import { MOCK_USERS } from "@/lib/users";
import { isInPast } from "@/lib/validation";
import ClassCard from "./ClassCard";
import UserSwitcher from "./UserSwitcher";
import MyBookings from "./MyBookings";

export default function ClassList() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [currentUser, setCurrentUser] = useState<MockUser>(MOCK_USERS[0]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchClasses()
      .then((data) => setClasses(data))
      .catch((err) => console.error("Failed to load classes", err))
      .finally(() => setLoading(false));
  }, []);

  function handleLocalUpdate(updated: ClassItem) {
    setClasses((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  }

  const upcoming = classes.filter((c) => !isInPast(c));
  const past = classes.filter((c) => isInPast(c));

  return (
    <div className="flex gap-6 p-6 sm:p-10">
      <div className="flex flex-1 flex-col gap-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              Arketa Booking
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Book your next class.
            </p>
          </div>
          <UserSwitcher currentUser={currentUser} onChange={setCurrentUser} />
        </header>

        {loading ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Loading classes…</p>
        ) : (
          <div className="flex flex-col gap-10">
            <section>
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Available
              </h2>
              {upcoming.length === 0 ? (
                <p className="text-sm text-zinc-500">No upcoming classes.</p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {upcoming.map((c) => (
                    <ClassCard
                      key={c.id}
                      classInfo={c}
                      currentUser={currentUser}
                      onLocalUpdate={handleLocalUpdate}
                    />
                  ))}
                </div>
              )}
            </section>

            {past.length > 0 && (
              <section>
                <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Past Classes
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {past.map((c) => (
                    <ClassCard
                      key={c.id}
                      classInfo={c}
                      currentUser={currentUser}
                      onLocalUpdate={handleLocalUpdate}
                      isPast
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      <aside className="w-72 shrink-0">
        <MyBookings
          classes={classes}
          currentUser={currentUser}
          onLocalUpdate={handleLocalUpdate}
        />
      </aside>
    </div>
  );
}
