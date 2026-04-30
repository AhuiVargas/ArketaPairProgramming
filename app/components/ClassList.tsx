"use client";

import { useEffect, useState } from "react";
import type { ClassItem, MockUser } from "@/types";
import { fetchClasses } from "@/lib/api";
import { MOCK_USERS } from "@/lib/users";
import { isInPast } from "@/lib/validation";
import ClassCard from "./ClassCard";
import UserSwitcher from "./UserSwitcher";
import MyBookings from "./MyBookings";

type Tab = "classes" | "my-bookings";

export default function ClassList() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [currentUser, setCurrentUser] = useState<MockUser>(MOCK_USERS[0]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("classes");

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

  const myBookingsCount = classes.filter(
    (c) => c.bookedUserIds.includes(currentUser.id) || c.waitlistUserIds.includes(currentUser.id)
  ).length;

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "classes", label: "All Classes" },
    { id: "my-bookings", label: "My Bookings", count: myBookingsCount },
  ];

  return (
    <div className="flex flex-col gap-6 p-6 sm:p-10">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Arketa Booking</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Book your next class.</p>
        </div>
        <UserSwitcher currentUser={currentUser} onChange={setCurrentUser} />
      </header>

      <div className="flex gap-1 border-b border-zinc-200 dark:border-zinc-800">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? "border-b-2 border-zinc-900 text-zinc-900 dark:border-zinc-100 dark:text-zinc-100"
                : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
            }`}
          >
            {tab.label}
            {tab.count != null && tab.count > 0 && (
              <span className="rounded-full bg-zinc-900 px-1.5 py-0.5 text-xs text-white dark:bg-zinc-100 dark:text-zinc-900">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Loading classes…</p>
      ) : activeTab === "classes" ? (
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
      ) : (
        <MyBookings
          classes={classes}
          currentUser={currentUser}
          onLocalUpdate={handleLocalUpdate}
        />
      )}
    </div>
  );
}
