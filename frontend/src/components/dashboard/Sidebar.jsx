import { NavLink, Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Boxes,
  Camera,
  Wrench,
  Bell,
  Users,
  FileBarChart,
  Settings,
  LogOut,
  TrainFront,
  ClipboardList,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";

const adminNav = [
  { to: "/dashboard/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/dashboard/admin/assets", label: "Assets", icon: Boxes },
  { to: "/dashboard/admin/inspections", label: "Inspections", icon: Camera },
  { to: "/dashboard/admin/maintenance", label: "Maintenance", icon: Wrench },
  { to: "/dashboard/admin/alerts", label: "Alerts", icon: Bell },
  { to: "/dashboard/admin/users", label: "Users", icon: Users },
  { to: "/dashboard/admin/reports", label: "Reports", icon: FileBarChart },
  { to: "/dashboard/admin/settings", label: "Settings", icon: Settings },
];

const inspectorNav = [
  { to: "/dashboard/inspector", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/dashboard/inspector/assets", label: "Assets", icon: Boxes },
  { to: "/dashboard/inspector/inspections", label: "Inspections", icon: ClipboardList },
  { to: "/dashboard/inspector/maintenance", label: "Maintenance", icon: Wrench },
  { to: "/dashboard/inspector/alerts", label: "Alerts", icon: Bell },
  { to: "/dashboard/inspector/reports", label: "Reports", icon: FileBarChart },
  { to: "/dashboard/inspector/settings", label: "Settings", icon: Settings },
];

const subtitle = { admin: "Track Fitting Inspection", inspector: "Inspector Console" };

export default function Sidebar({ open = false, onClose = () => {}, role = "admin", unreadAlerts = 0 }) {
  const baseNav = role === "inspector" ? inspectorNav : adminNav;
  const navItems = baseNav.map((item) => {
    if (item.label === "Alerts" && unreadAlerts > 0) {
      return { ...item, badge: unreadAlerts > 99 ? "99+" : unreadAlerts };
    }
    return item;
  });

  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <>
      {/* Mobile scrim */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col bg-brand-bg transition-transform duration-200 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        } lg:z-30`}
      >
        {/* Brand */}
        <Link to="/" className="flex items-center gap-3 px-6 py-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-mint/15">
            <TrainFront size={20} className="text-brand-mint" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <div className="truncate text-[1.05rem] font-semibold leading-tight text-white">
              RailSentry
            </div>
            <div className="truncate text-[0.72rem] text-white/45">{subtitle[role]}</div>
          </div>
        </Link>

        {/* Nav */}
        <nav className="mt-2 flex-1 space-y-1 px-3">
          {navItems.map(({ to, label, icon: Icon, badge, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `group flex items-center justify-between rounded-lg px-3.5 py-2.5 text-[0.87rem] transition-colors duration-150 ${
                  isActive
                    ? "bg-brand-mint text-brand-bg font-medium"
                    : "text-white/60 hover:bg-white/[0.06] hover:text-white/90"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3">
                    <Icon size={17} strokeWidth={1.9} />
                    {label}
                  </span>
                  {badge ? (
                    <span
                      className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[0.68rem] font-bold ${
                        isActive ? "bg-brand-bg text-brand-mint" : "bg-brand-crit text-white shadow-sm"
                      }`}
                    >
                      {badge}
                    </span>
                  ) : null}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="border-t border-white/[0.08] px-3 py-4">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-[0.87rem] text-white/55 transition-colors hover:bg-white/[0.06] hover:text-white/90"
          >
            <LogOut size={17} strokeWidth={1.9} />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
