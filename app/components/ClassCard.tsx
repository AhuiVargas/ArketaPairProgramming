"use client";

import { useState } from "react";
import type { ClassItem, MockUser } from "@/types";
import { bookClass, cancelBooking } from "@/lib/api";
import { MOCK_USERS } from "@/lib/users";

type Props = {
  classInfo: ClassItem;
  currentUser: MockUser;
  onLocalUpdate: (updated: ClassItem) => void;
  isPast?: boolean;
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

function userName(id: string): string {
  return MOCK_USERS.find((u) => u.id === id)?.name ?? id;
}

export default function ClassCard({ classInfo, currentUser, onLocalUpdate, isPast = false }: Props) {
  const [pending, setPending] = useState(false);
  const bookedCount = classInfo.bookedUserIds.length;
  const spotsLeft = classInfo.capacity - bookedCount;
  const isBooked = classInfo.bookedUserIds.includes(currentUser.id);
  const isWaitlisted = classInfo.waitlistUserIds.includes(currentUser.id);

  async function handleBook() {
    setPending(true);
    onLocalUpdate({ ...classInfo, bookedUserIds: [...classInfo.bookedUserIds, currentUser.id] });
    try {
      const { class: confirmed } = await bookClass(classInfo.id, currentUser.id);
      onLocalUpdate(confirmed);
    } catch (err) {
      console.error(err);
      onLocalUpdate(classInfo);
    } finally {
      setPending(false);
    }
  }

  async function handleJoinWaitlist() {
    setPending(true);
    onLocalUpdate({ ...classInfo, waitlistUserIds: [...classInfo.waitlistUserIds, currentUser.id] });
    try {
      const { class: confirmed } = await bookClass(classInfo.id, currentUser.id);
      onLocalUpdate(confirmed);
    } catch (err) {
      console.error(err);
      onLocalUpdate(classInfo);
    } finally {
      setPending(false);
    }
  }

  async function handleCancel() {
    setPending(true);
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
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex gap-4 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-1 flex-col gap-3">
        <div>
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            {classInfo.name}
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            with {classInfo.instructor}
          </p>
        </div>

        <div className="text-sm text-zinc-700 dark:text-zinc-300">
          <div>{formatWhen(classInfo.datetime)}</div>
          {!isPast && (
            <div>
              {bookedCount} of {classInfo.capacity} booked
              {spotsLeft > 0 ? ` · ${spotsLeft} spots left` : " · Full"}
              {classInfo.waitlistUserIds.length > 0 && ` · ${classInfo.waitlistUserIds.length} on waitlist`}
            </div>
          )}
        </div>

        {!isPast && (
          <div className="mt-1 flex gap-2">
            {isBooked ? (
              <button
                onClick={handleCancel}
                disabled={pending}
                aria-label={`Cancel ${classInfo.name} as ${currentUser.name}`}
                className="rounded border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-900 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
            ) : isWaitlisted ? (
              <button
                onClick={handleCancel}
                disabled={pending}
                aria-label={`Leave waitlist for ${classInfo.name} as ${currentUser.name}`}
                className="rounded border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-900 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                Leave Waitlist
              </button>
            ) : spotsLeft === 0 ? (
              <button
                onClick={handleJoinWaitlist}
                disabled={pending}
                aria-label={`Join waitlist for ${classInfo.name} as ${currentUser.name}`}
                className="rounded bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
              >
                Join Waitlist
              </button>
            ) : (
              <button
                onClick={handleBook}
                disabled={pending}
                aria-label={`Book ${classInfo.name} as ${currentUser.name}`}
                className="rounded bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
              >
                Book
              </button>
            )}
          </div>
        )}
      </div>

      {(classInfo.bookedUserIds.length > 0 || classInfo.waitlistUserIds.length > 0) && (
        <div className="flex w-28 shrink-0 flex-col gap-2 border-l border-zinc-100 pl-4 dark:border-zinc-800">
          {classInfo.bookedUserIds.length > 0 && (
            <div>
              <p className="text-xs font-medium text-zinc-400 dark:text-zinc-500">Booked</p>
              <ul className="mt-1 flex flex-col gap-1">
                {classInfo.bookedUserIds.map((id) => (
                  <li key={id} className="text-xs text-zinc-600 dark:text-zinc-400">{userName(id)}</li>
                ))}
              </ul>
            </div>
          )}
          {classInfo.waitlistUserIds.length > 0 && (
            <div>
              <p className="text-xs font-medium text-zinc-400 dark:text-zinc-500">Waitlist</p>
              <ul className="mt-1 flex flex-col gap-1">
                {classInfo.waitlistUserIds.map((id) => (
                  <li key={id} className="text-xs text-zinc-600 dark:text-zinc-400">{userName(id)}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
