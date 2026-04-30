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

type BookingCardProps = {
  classInfo: ClassItem;
  status: "booked" | "waitlisted";
  onCancel: (classInfo: ClassItem) => void;
};

function BookingCard({ classInfo, status, onCancel }: BookingCardProps) {
  const isWaitlisted = status === "waitlisted";

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">{classInfo.name}</h3>
          <p className="text-sm text-zinc-500">with {classInfo.instructor}</p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
            isWaitlisted
              ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300"
              : "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
          }`}
        >
          {isWaitlisted ? "Waitlisted" : "Booked"}
        </span>
      </div>

      <div className="text-sm text-zinc-600 dark:text-zinc-400">
        {formatWhen(classInfo.datetime)}
      </div>

      {isWaitlisted && (
        <p className="text-xs text-zinc-400 dark:text-zinc-500">
          Position {classInfo.waitlistUserIds.indexOf(classInfo.id) + 1} on the waitlist.
          You&apos;ll be promoted if a spot opens.
        </p>
      )}

      <button
        onClick={() => onCancel(classInfo)}
        className="mt-auto rounded border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
      >
        {isWaitlisted ? "Leave Waitlist" : "Cancel Booking"}
      </button>
    </div>
  );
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
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="text-base font-medium text-zinc-900 dark:text-zinc-50">No bookings yet</p>
        <p className="text-sm text-zinc-500">Head to All Classes to book your first session.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {booked.length > 0 && (
        <section>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Upcoming
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {booked.map((c) => (
              <BookingCard key={c.id} classInfo={c} status="booked" onCancel={handleCancel} />
            ))}
          </div>
        </section>
      )}

      {waitlisted.length > 0 && (
        <section>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Waitlisted
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {waitlisted.map((c) => (
              <BookingCard key={c.id} classInfo={c} status="waitlisted" onCancel={handleCancel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
