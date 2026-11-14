import { Link, useRouterState, useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
  LayoutDashboard,
  BookOpen,
  Users,
  GraduationCap,
  CalendarDays,
  FileText,
  Settings,
  LogOut,
  UserCheck,
  Star,
  Wallet,
  BarChart3,
  Zap,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../contexts/auth-context";
import { API_URL } from "@/lib/api/client";
import { DarkModeToggle, NotificationBell } from "./shared-components";
import { GlobalSearch } from "./admin/global-search";

type NavItem = { to: string; label: string; icon: LucideIcon; exact?: boolean };

const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Vue d'ensemble",
    items: [
      { to: "/admin", label: "Tableau de bord", icon: LayoutDashboard, exact: true },
      { to: "/admin/kpi", label: "KPI Formations (IT-CFP)", icon: BarChart3 },
    ],
  },
  {
    label: "Gestion pédagogique",
    items: [
      { to: "/admin/formations", label: "Formations", icon: BookOpen },
      { to: "/admin/sessions", label: "Sessions", icon: CalendarDays },
      { to: "/admin/planning-copilot", label: "Copilote IA", icon: Sparkles },
      { to: "/admin/formateurs", label: "Formateurs", icon: GraduationCap },
      { to: "/admin/participants", label: "Participants", icon: Users },
    ],
  },
  {
    label: "Gouvernance & conformité",
    items: [
      { to: "/admin/approbations", label: "Approbations", icon: UserCheck },
      { to: "/admin/paiements", label: "Règlements & Paiements", icon: Wallet },
      { to: "/admin/documents", label: "Documents & Signatures", icon: FileText },
      { to: "/admin/evaluations", label: "Évaluations", icon: Star },
    ],
  },
];

export function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.navigate({ to: "/" });
  };

  const displayName =
    user?.prenom || user?.nom
      ? `${user?.prenom ?? ""} ${user?.nom ?? ""}`.trim()
      : user?.username || "Administrateur";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between overflow-hidden bg-sidebar text-sidebar-foreground shadow-[0_1px_8px_rgba(0,0,0,0.08)] md:flex">
          <div className="flex h-full flex-col overflow-hidden">
            <div className="flex h-16 items-center justify-between bg-sidebar px-4">
              <div className="flex items-center gap-2">
                <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
                  <Zap className="h-4 w-4" fill="currentColor" />
                </div>
                <div className="flex flex-col">
                  <span className="font-display text-base font-semibold leading-none tracking-tight text-white">
                    steg_form
                  </span>
                  <span className="mt-1 text-[10px] font-semibold uppercase leading-none tracking-wider text-sidebar-foreground/40">
                    CFP Bizerte
                  </span>
                </div>
              </div>
              <span className="rounded-full bg-sky/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky">
                Admin
              </span>
            </div>

            <nav className="flex-1 space-y-4 overflow-y-auto px-2 py-3">
              {navGroups.map((group) => (
                <div key={group.label}>
                  <p className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sidebar-foreground/35">
                    {group.label}
                  </p>
                  <div className="mt-1 space-y-0.5">
                    {group.items.map((n) => {
                      const active = n.exact ? pathname === n.to : pathname.startsWith(n.to);
                      return (
                        <Link
                          key={n.to}
                          to={n.to}
                          className={
                            "flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] transition-all " +
                            (active
                              ? "bg-primary font-medium text-primary-foreground shadow-sm"
                              : "text-sidebar-foreground/80 hover:bg-white/10 hover:text-white")
                          }
                        >
                          <n.icon className="h-[18px] w-[18px]" />
                          <span className="truncate">{n.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            <div className="bg-sidebar p-2">
              <div className="mb-2 flex items-center justify-between rounded-xl bg-white/5 p-2.5">
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <div className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {user?.avatarUrl ? (
                      <img
                        src={`${API_URL}${user.avatarUrl}`}
                        alt="Avatar"
                        className="h-full w-full object-cover"
                      />
                    ) : user ? (
                      user.username.slice(0, 2).toUpperCase()
                    ) : (
                      "U"
                    )}
                  </div>
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-[13px] font-semibold leading-tight text-white">
                      {displayName}
                    </span>
                    <span className="truncate text-[11px] text-sidebar-foreground/50">
                      Chef Division CFP Bizerte
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between px-1">
                <Link
                  to="/admin/parametres"
                  className="flex items-center gap-1.5 text-xs text-sidebar-foreground/60 transition-colors hover:text-white"
                >
                  <Settings className="h-4 w-4" /> Paramètres
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 text-xs text-destructive transition-colors hover:text-red-300"
                >
                  <LogOut className="h-4 w-4" /> Déconnexion
                </button>
              </div>
            </div>
          </div>
        </aside>

        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-4 bg-background/80 px-6 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
            <GlobalSearch />
            <div className="hidden items-center gap-2 rounded-full bg-secondary px-3 py-1 lg:flex">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              <span className="text-[13px] font-medium text-muted-foreground">
                CFP Bizerte : Opérationnel
              </span>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <DarkModeToggle />
              <NotificationBell />
              <div className="mx-1 h-6 w-px bg-border" />
              <div className="flex items-center gap-2">
                <div className="grid h-8 w-8 place-items-center overflow-hidden rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                  {user?.avatarUrl ? (
                    <img
                      src={`${API_URL}${user.avatarUrl}`}
                      alt="Avatar"
                      className="h-full w-full object-cover"
                    />
                  ) : user ? (
                    user.username.slice(0, 2).toUpperCase()
                  ) : (
                    "U"
                  )}
                </div>
                <span className="hidden text-[13px] font-semibold text-foreground xl:inline">
                  {displayName}
                </span>
              </div>
            </div>
          </header>

          <main className="flex-1 bg-background px-6 py-6">
            <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <h1 className="font-display text-[28px] font-extrabold leading-tight tracking-tight text-foreground md:text-[32px]">
                  {title}
                </h1>
                {subtitle && (
                  <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                    {subtitle}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>
            </div>
            {children}
          </main>

          <footer className="bg-card px-6 py-3 shadow-[0_-1px_4px_rgba(0,0,0,0.02)]">
            <div className="flex flex-col items-center justify-between gap-1 text-[12px] text-muted-foreground sm:flex-row">
              <span>
                STEG Direction de la Formation — Centre de Formation Professionnelle de Bizerte
                (IT-CFP-002)
              </span>
              <div className="flex items-center gap-4">
                <span>v2.4.1-admin</span>
                <span className="font-medium text-primary">Support Interne Ext. 4412</span>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
