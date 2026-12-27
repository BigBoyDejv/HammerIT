"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { formatDateSk, formatTimeSk, normalizePortalLink } from "@/lib/constants";
import {
  notificationService,
  type NotificationRow,
} from "@/lib/services/notificationService";
import {
  BellIcon,
  CheckCircleIcon,
  TrashIcon,
} from "../../components/Icons";
import { usePortal } from "../../components/PortalShell";

export default function NotificationsPage() {
  const router = useRouter();
  const { userId, refreshUnreadCounts } = usePortal();
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await notificationService.getNotifications(userId, 50, 0);
      setNotifications(data);
    } catch (err) {
      console.error("Failed loading notifications:", err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  async function handleMarkAllRead() {
    try {
      await notificationService.markAllAsRead(userId);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      await refreshUnreadCounts();
    } catch (err) {
      console.error("Mark all read failed:", err);
    }
  }

  async function handleOpen(notification: NotificationRow) {
    if (!notification.read) {
      try {
        await notificationService.markAsRead(notification.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notification.id ? { ...n, read: true } : n)),
        );
        void refreshUnreadCounts();
      } catch (err) {
        console.error("Mark read failed:", err);
      }
    }
    if (notification.link) {
      router.push(normalizePortalLink(notification.link));
    }
  }

  async function handleDelete(id: string) {
    try {
      await notificationService.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      void refreshUnreadCounts();
    } catch (err) {
      console.error("Delete notification failed:", err);
    }
  }

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visible =
    filter === "unread"
      ? notifications.filter((n) => !n.read)
      : notifications;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 py-6 md:py-8 flex flex-col gap-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] leading-[32px] md:text-[32px] font-bold text-light-on-surface tracking-[-0.02em]">
            Upozornenia
          </h1>
          <p className="text-[14px] text-light-on-surface-variant">
            {unreadCount} neprečítaných · {notifications.length} celkovo
          </p>
        </div>

        <button
          type="button"
          onClick={handleMarkAllRead}
          disabled={unreadCount === 0}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-[8px] bg-light-surface border border-divider text-[13px] font-semibold text-light-on-surface hover:border-light-outline-strong disabled:opacity-50 cursor-pointer"
        >
          <CheckCircleIcon className="w-4 h-4 text-emerald-600" />
          <span>Označiť všetko ako prečítané</span>
        </button>
      </header>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={cn(
            "px-4 py-2 rounded-[8px] text-[13px] font-semibold border cursor-pointer",
            filter === "all"
              ? "bg-carbon-steel text-light-surface border-carbon-steel"
              : "bg-light-surface text-light-on-surface-variant border-divider",
          )}
        >
          Všetky
        </button>
        <button
          type="button"
          onClick={() => setFilter("unread")}
          className={cn(
            "px-4 py-2 rounded-[8px] text-[13px] font-semibold border cursor-pointer",
            filter === "unread"
              ? "bg-carbon-steel text-light-surface border-carbon-steel"
              : "bg-light-surface text-light-on-surface-variant border-divider",
          )}
        >
          Neprečítané ({unreadCount})
        </button>
      </div>

      <section className="rounded-[12px] bg-light-surface border border-divider overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-16 rounded-[8px] bg-light-surface-container animate-pulse"
              />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="p-10 text-center flex flex-col items-center gap-2 text-light-on-surface-variant">
            <BellIcon className="w-8 h-8 opacity-40" />
            <p className="text-[14px]">Žiadne upozornenia.</p>
          </div>
        ) : (
          <ul className="divide-y divide-divider">
            {visible.map((notif) => (
              <li
                key={notif.id}
                className={cn(
                  "p-4 sm:p-5 flex items-start justify-between gap-3 transition-colors",
                  !notif.read
                    ? "bg-amber-50/50"
                    : "hover:bg-light-surface-container-low",
                )}
              >
                <button
                  type="button"
                  onClick={() => handleOpen(notif)}
                  className="text-left flex items-start gap-3 flex-1 min-w-0 cursor-pointer"
                >
                  <span
                    className={cn(
                      "w-2.5 h-2.5 rounded-full mt-1.5 shrink-0",
                      !notif.read ? "bg-craft-amber" : "bg-divider",
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold text-light-on-surface">
                      {notif.title}
                    </p>
                    <p className="text-[13px] text-light-on-surface-variant mt-0.5">
                      {notif.message}
                    </p>
                    <p className="text-[11px] text-light-on-surface-variant mt-1">
                      {formatDateSk(notif.created_at)} ·{" "}
                      {formatTimeSk(notif.created_at)}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(notif.id)}
                  aria-label="Odstrániť upozornenie"
                  className="w-8 h-8 rounded-[6px] inline-flex items-center justify-center text-light-on-surface-variant hover:text-light-error hover:bg-red-50 shrink-0 cursor-pointer"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
