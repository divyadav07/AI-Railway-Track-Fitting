import { useState, useEffect, useCallback } from "react";
import { Bell, Menu, ScanLine } from "lucide-react";
import ScannerModal from "../scanner/ScannerModal.jsx";
import NotificationsDropdown from "./NotificationsDropdown.jsx";
import { getAlerts, updateAlertStatus } from "../../api/alerts.js";
import { useAuth } from "../../context/AuthContext.jsx";

export default function Topbar({
  user: propUser,
  role = "admin",
  onMenuClick = () => {},
}) {
  const { user: authUser } = useAuth();
  const user = propUser || {
    name: authUser?.Name || (role === "admin" ? "Admin" : "Inspector"),
    role: role === "admin" ? "Administrator" : "Inspector",
    initials: (authUser?.Name || "U").slice(0, 2).toUpperCase(),
  };

  const [scannerOpen, setScannerOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchLiveAlerts = useCallback(async () => {
    try {
      const res = await getAlerts();
      if (res?.data && Array.isArray(res.data)) {
        setAlerts(res.data);
        const unread = res.data.filter(
          (a) => (a.status || "").toLowerCase() === "unread"
        ).length;
        setUnreadCount(unread);
      }
    } catch (err) {
      // Graceful fallback: maintain current state
    }
  }, []);

  useEffect(() => {
    fetchLiveAlerts();
    // Poll for dynamic track alerts every 20 seconds
    const interval = setInterval(fetchLiveAlerts, 20000);
    return () => clearInterval(interval);
  }, [fetchLiveAlerts, authUser?.ID]);

  const handleMarkAsRead = async (alertId) => {
    try {
      await updateAlertStatus(alertId, "Read");
      setAlerts((prev) =>
        prev.map((a) => (a.alert_id === alertId ? { ...a, status: "Read" } : a))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // update state optimistically
      setAlerts((prev) =>
        prev.map((a) => (a.alert_id === alertId ? { ...a, status: "Read" } : a))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }
  };

  const handleMarkAllAsRead = async () => {
    const unreadAlerts = alerts.filter(
      (a) => (a.status || "").toLowerCase() === "unread"
    );
    try {
      await Promise.all(
        unreadAlerts.map((a) => updateAlertStatus(a.alert_id, "Read").catch(() => {}))
      );
    } finally {
      setAlerts((prev) => prev.map((a) => ({ ...a, status: "Read" })));
      setUnreadCount(0);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-5 border-b border-brand-border bg-white px-4 sm:px-6 lg:justify-end lg:px-8">
        <button
          className="flex h-9 w-9 items-center justify-center rounded-lg text-brand-text lg:hidden"
          onClick={onMenuClick}
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>

        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-brand-mint/15 px-3 py-1.5 text-[0.82rem] font-semibold text-brand-mintDark hover:bg-brand-mint hover:text-brand-bg transition-colors shadow-sm"
            title="Start single-photo track scan"
          >
            <ScanLine size={16} strokeWidth={2.2} />
            <span className="hidden sm:inline">Start Scan</span>
          </button>

          {/* Notifications Bell with dynamic unread count & dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotificationsOpen((prev) => !prev)}
              className={`relative flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                notificationsOpen
                  ? "bg-brand-mint/20 text-brand-mintDark"
                  : "text-brand-sub hover:bg-brand-off hover:text-brand-text"
              }`}
              aria-label="Notifications"
              title={`${unreadCount} unread track alerts`}
            >
              <Bell size={18} strokeWidth={1.9} />
              {unreadCount > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-crit px-1 text-[0.62rem] font-bold text-white shadow-sm animate-pulse">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              ) : null}
            </button>

            <NotificationsDropdown
              open={notificationsOpen}
              onClose={() => setNotificationsOpen(false)}
              alerts={alerts}
              unreadCount={unreadCount}
              onMarkAsRead={handleMarkAsRead}
              onMarkAllAsRead={handleMarkAllAsRead}
              role={role}
            />
          </div>

          <button className="flex items-center gap-2.5 rounded-lg py-1.5 pl-1.5 pr-2 transition-colors hover:bg-brand-off">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-bg text-[0.72rem] font-medium text-brand-mint">
              {user.initials}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-[0.82rem] font-medium leading-tight text-brand-text">
                {user.name}
              </span>
              <span className="block text-[0.72rem] leading-tight text-brand-sub">{user.role}</span>
            </span>
          </button>
        </div>
      </header>

      <ScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} />
    </>
  );
}
