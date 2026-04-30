"use client";

import type { ClassItem, MockUser } from "@/types";
import { cancelBooking } from "@/lib/api";

type Props = {
  classes: ClassItem[];
  currentUser: MockUser;
  onLocalUpdate: (updated: ClassItem) => void;
};

function formatWhen(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function MyBookings({ classes, currentUser, onLocalUpdate }: Props) {
  const booked = classes.filter((c) => c.bookedUserIds.includes(currentUser.id));
  const waitlisted = classes.filter((c) => c.waitlistUserIds.includes(currentUser.id));

  async function handleCancel(classInfo: ClassItem) {
    onLocalUpdate({
      ...classInfo,
      bookedUserIds: classInfo.bookedUserIds.filter((id) => id !== currentUser.id),
      waitlistUserIds: classInfo.waitlistUserIds.filter((id) => id !== currentUser.id),
    });
    try {
      const confirmed = await cancelBooking(classInfo.id, currentUser.id);
      onLocalUpdate(confirmed);
    } catch (err) {
      console.error(err);
      onLocalUpdate(classInfo);
    }
  }

  if (booked.length === 0 && waitlisted.length === 0) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-50">My Bookings</h2>
        <p className="text-sm text-zinc-500">No bookings yet.</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="mb-3 text-sm font-semibold text-zinc-900 dark:text-zinc-50">My Bookings</h2>
      <ul className="flex flex-col divide-y divide-zinc-100 dark:divide-zinc-800">
        {booked.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-4 py-2">
            <div>
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{c.name}</p>
              <p className="text-xs text-zinc-500">{formatWhen(c.datetime)}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900 dark:text-green-300">
                Booked
              </span>
              <button
                onClick={() => handleCancel(c)}
                className="text-xs text-zinc-500 underline hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                Cancel
              </button>
            </div>
          </li>
        ))}
        {waitlisted.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-4 py-2">
            <div>
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{c.name}</p>
              <p className="text-xs text-zinc-500">{formatWhen(c.datetime)}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300">
                Waitlisted
              </span>
              <button
                onClick={() => handleCancel(c)}
                className="text-xs text-zinc-500 underline hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                Leave
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
