import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  BookOpen,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  Lightbulb,
  MoreHorizontal,
  Plus,
  QrCode,
  Search,
  ShieldAlert,
  Star,
  TrendingUp,
  Users,
  XCircle,
  Zap,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { AdminShell } from "@/components/admin-shell";
import { useAuth } from "@/contexts/auth-context";
import { getFormations } from "@/lib/api/formations";
import { getSessions } from "@/lib/api/sessions";
import { getParticipants } from "@/lib/api/users";
import { getFormateurs } from "@/lib/api/formateurs";
import { queryKeys } from "@/lib/api/query-keys";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

const MONTH_LABELS = [
  "Jan",
  "Fév",
  "Mar",
  "Avr",
  "Mai",
  "Juin",
  "Juil",
  "Août",
  "Sep",
  "Oct",
  "Nov",
  "Déc",
];

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

function AdminDashboard() {
  const { user } = useAuth();
  const [sessionFilter, setSessionFilter] = useState<"all" | "today" | "week">("all");
  const [search, setSearch] = useState("");

  const { data: formations } = useQuery({
    queryKey: queryKeys.formations,
    queryFn: () => getFormations(),
  });
  const { data: sessions } = useQuery({
    queryKey: queryKeys.sessions,
    queryFn: () => getSessions(),
  });
  const { data: participants } = useQuery({
    queryKey: queryKeys.participants,
    queryFn: getParticipants,
  });
  const { data: formateurs } = useQuery({
    queryKey: queryKeys.formateurs,
    queryFn: () => getFormateurs(),
  });

  const now = new Date();
  const currentYear = now.getFullYear();

  const sessionsCeMois =
    sessions?.filter((s) => {
      const d = new Date(s.dateDebut);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }) || [];

  const monthly = useMemo(() => {
    return Array.from({ length: 12 }, (_, month) => {
      const monthSessions = (sessions || []).filter((s) => {
        const d = new Date(s.dateDebut);
        return d.getFullYear() === currentYear && d.getMonth() === month;
      });
      const completed = monthSessions.filter((s) => s.isCompleted).length;
      const planned = monthSessions.length - completed;
      return { month, completed, planned, total: monthSessions.length };
    });
  }, [sessions, currentYear]);

  const maxMonthly = Math.max(1, ...monthly.map((m) => m.total));
  const peakMonth = monthly.reduce((best, m) => (m.total > best.total ? m : best), monthly[0]);
  const totalYear = monthly.reduce((sum, m) => sum + m.total, 0);
  const completedYear = monthly.reduce((sum, m) => sum + m.completed, 0);
  const completionRate = totalYear > 0 ? Math.round((completedYear / totalYear) * 100) : 0;
  const totalParticipantsYear =
    sessions
      ?.filter((s) => new Date(s.dateDebut).getFullYear() === currentYear)
      .reduce((acc, s) => acc + (s.participants?.length || 0), 0) ?? 0;

  const totalCapacity =
    sessions?.reduce((acc, s) => acc + (s.capaciteMax || s.formation?.capaciteMax || 0), 0) ?? 0;
  const totalEnrolled = sessions?.reduce((acc, s) => acc + (s.participants?.length || 0), 0) ?? 0;
  const occupancy =
    totalCapacity > 0 ? Math.min(100, Math.round((totalEnrolled / totalCapacity) * 100)) : 0;

  const weekAhead = new Date(now);
  weekAhead.setDate(weekAhead.getDate() + 7);
  const nextWeekCount =
    sessions?.filter((s) => {
      const d = new Date(s.dateDebut);
      return d >= now && d <= weekAhead;
    }).length || 0;

  const upcomingSessions = (sessions || [])
    .filter((s) => new Date(s.dateDebut) >= new Date(now.toDateString()))
    .sort((a, b) => new Date(a.dateDebut).getTime() - new Date(b.dateDebut).getTime());

  const todaySessions = upcomingSessions.filter(
    (s) => new Date(s.dateDebut).toDateString() === now.toDateString(),
  );
  const weekSessions = upcomingSessions.filter((s) => new Date(s.dateDebut) <= weekAhead);

  const tableSessions = upcomingSessions.filter((s) => {
    if (sessionFilter === "today")
      return new Date(s.dateDebut).toDateString() === now.toDateString();
    if (sessionFilter === "week") return new Date(s.dateDebut) <= weekAhead;
    return true;
  });

  const searchedSessions = tableSessions
    .filter((s) => {
      if (search === "") return true;
      const haystack = `${s.formation?.titre ?? ""} ${s.lieu ?? ""} ${s.formateurs
        ?.map((f) => `${f.prenom} ${f.nom}`)
        .join(" ")}`.toLowerCase();
      return haystack.includes(search.toLowerCase());
    })
    .slice(0, 6);

  const recentActivity = [...(sessions || [])]
    .sort((a, b) => new Date(b.dateDebut).getTime() - new Date(a.dateDebut).getTime())
    .slice(0, 4);

  const kpis = [
    {
      label: "Sessions ce mois",
      value: String(sessionsCeMois.length),
      icon: Calendar,
      tint: "bg-primary/10 text-primary",
      footer: (
        <>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />+{nextWeekCount} cette
            semaine
          </span>
          <span className="text-[11px] text-muted-foreground">Total : {totalYear}</span>
        </>
      ),
    },
    {
      label: "Participants actifs",
      value: String(participants?.length || 0),
      icon: Users,
      tint: "bg-sky/15 text-secondary",
      footer: (
        <div className="w-full space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-muted-foreground">Capacité d'accueil globale</span>
            <span className="font-semibold text-secondary">{occupancy}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-primary" style={{ width: `${occupancy}%` }} />
          </div>
        </div>
      ),
    },
    {
      label: "Formations au catalogue",
      value: String(formations?.length || 0),
      icon: BookOpen,
      tint: "bg-primary/10 text-primary",
      suffix: "modules",
      footer: (
        <>
          <span className="text-[11px] text-muted-foreground">
            <strong className="text-foreground">{formateurs?.length ?? 0}</strong> formateurs actifs
          </span>
          <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-foreground">
            100% CNFCPP
          </span>
        </>
      ),
    },
    {
      label: "Taux de satisfaction",
      value: "98%",
      icon: TrendingUp,
      tint: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
      star: true,
      footer: (
        <>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" /> Cible STEG : ≥70%
          </span>
          <span className="text-[11px] text-muted-foreground">1 240 avis MSF</span>
        </>
      ),
    },
  ];

  return (
    <AdminShell
      title={
        user?.prenom
          ? `Bonjour, Ing. ${user.prenom}.`
          : `Bonjour, ${user?.username || "Administrateur"}.`
      }
      subtitle="Pilotage des formations techniques, habilitations et sessions du Centre CFP Bizerte."
      actions={
        <>
          <button className="inline-flex items-center gap-2 rounded-xl bg-card px-4 py-2.5 text-[13px] font-semibold text-foreground shadow-[var(--shadow-soft)] transition-colors hover:bg-secondary">
            <Download className="h-4 w-4 text-muted-foreground" /> Exporter le rapport (PDF/Excel)
          </button>
          <Link
            to="/admin/sessions"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-[13px] font-semibold text-primary-foreground shadow-md transition-all hover:shadow-lg hover:brightness-105 active:scale-95"
          >
            <Plus className="h-4 w-4" /> Nouvelle session
          </Link>
        </>
      }
    >
      <div className="mb-5 inline-flex items-center gap-2 rounded-xl bg-secondary px-3 py-1.5 text-[11px] text-muted-foreground shadow-sm">
        <Lightbulb className="h-4 w-4 text-primary" />
        <span>
          <span className="font-semibold text-foreground">Astuce :</span> Triez et filtrez chaque
          tableau pour retrouver une session, un agent ou un document en quelques secondes.
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="flex flex-col justify-between gap-4 rounded-2xl bg-card p-5 shadow-[var(--shadow-soft)] transition-all hover:shadow-[var(--shadow-lift)]"
          >
            <div className="flex items-start justify-between">
              <div className="flex flex-col">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {k.label}
                </span>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-display text-[34px] font-extrabold leading-none tracking-tight text-foreground tabular-nums">
                    {k.value}
                  </span>
                  {k.suffix && (
                    <span className="text-[13px] font-semibold text-foreground">{k.suffix}</span>
                  )}
                  {k.star && <Star className="h-4 w-4 fill-amber-400 text-amber-400" />}
                </div>
              </div>
              <div className={`grid h-12 w-12 place-items-center rounded-xl ${k.tint}`}>
                <k.icon className="h-6 w-6" />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">{k.footer}</div>
          </div>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Chart */}
        <div className="rounded-2xl bg-card p-5 shadow-[var(--shadow-soft)] lg:col-span-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-bold text-foreground">
                  Volume des sessions par mois
                </h2>
                <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                  Année {currentYear}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Suivi de la charge d'instruction et des sessions habilitantes au CFP
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-secondary p-1 text-[11px] font-medium">
              <button className="rounded-lg bg-card px-3 py-1.5 font-semibold text-primary shadow-sm">
                12 mois
              </button>
              <button className="rounded-lg px-3 py-1.5 text-muted-foreground hover:text-foreground">
                6 mois
              </button>
              <button className="rounded-lg px-3 py-1.5 text-muted-foreground hover:text-foreground">
                30 jours
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-5 text-[11px]">
            <span className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-primary" />
              <span className="font-medium text-foreground">Sessions réalisées</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-sky" />
              <span className="font-medium text-foreground">Sessions planifiées</span>
            </span>
            <span className="ml-auto inline-flex items-center gap-1.5 text-muted-foreground">
              <Zap className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              Pic : {MONTH_LABELS[peakMonth.month]} {currentYear}
            </span>
          </div>

          <div className="relative mt-4 h-56 w-full">
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-40">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-px w-full bg-border/60" />
              ))}
            </div>
            <div className="relative flex h-full items-end justify-between gap-1.5 px-1">
              {monthly.map((m) => {
                const isPeak = m.month === peakMonth.month && peakMonth.total > 0;
                return (
                  <div
                    key={m.month}
                    className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <div className="relative flex w-full max-w-[30px] flex-col items-center gap-0.5">
                      {isPeak && m.total > 0 && (
                        <span className="absolute -top-6 rounded bg-primary px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground shadow-sm">
                          {m.total} sess.
                        </span>
                      )}
                      <div
                        className={`w-full rounded-t-sm bg-sky transition-all group-hover:brightness-110 ${
                          isPeak ? "ring-2 ring-primary/30" : ""
                        }`}
                        style={{ height: `${Math.max(2, (m.planned / maxMonthly) * 150)}px` }}
                        title={`${m.planned} planifiée(s)`}
                      />
                      <div
                        className="w-full rounded-t-sm bg-primary transition-all group-hover:brightness-110"
                        style={{ height: `${Math.max(2, (m.completed / maxMonthly) * 150)}px` }}
                        title={`${m.completed} réalisée(s)`}
                      />
                    </div>
                    <span
                      className={`text-[10px] ${
                        isPeak ? "font-bold text-primary" : "text-muted-foreground"
                      }`}
                    >
                      {MONTH_LABELS[m.month]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-4 border-t border-border pt-3">
            <div>
              <span className="text-[10px] text-muted-foreground">Total annuel</span>
              <p className="font-display text-base font-bold text-foreground">
                {totalYear} sessions
              </p>
            </div>
            <div>
              <span className="text-[10px] text-muted-foreground">Sessions réalisées</span>
              <p className="font-display text-base font-bold text-emerald-600">{completionRate}%</p>
            </div>
            <div>
              <span className="text-[10px] text-muted-foreground">Participants cumulés</span>
              <p className="font-display text-base font-bold text-primary">
                {totalParticipantsYear}
              </p>
            </div>
          </div>
        </div>

        {/* Activity */}
        <div className="rounded-2xl bg-card p-5 shadow-[var(--shadow-soft)] lg:col-span-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold text-foreground">Activité récente</h2>
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
            </div>
            <Link
              to="/admin/sessions"
              className="text-[11px] font-semibold text-primary hover:underline"
            >
              Historique
            </Link>
          </div>

          <div className="relative mt-5 space-y-5 before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-secondary">
            {recentActivity.length === 0 && (
              <p className="relative z-10 rounded-lg bg-secondary p-3 text-[12px] text-muted-foreground">
                Aucune activité enregistrée pour le moment.
              </p>
            )}
            {recentActivity.map((s) => {
              const cancelled = s.isCancelled;
              const completed = s.isCompleted;
              return (
                <div key={s.id} className="relative flex items-start gap-3">
                  <div
                    className={`z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full ring-4 ring-card ${
                      cancelled
                        ? "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300"
                        : completed
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                          : "bg-primary/10 text-primary"
                    }`}
                  >
                    {cancelled ? (
                      <XCircle className="h-3.5 w-3.5" />
                    ) : completed ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <CalendarDays className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          cancelled
                            ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                            : completed
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : "bg-primary/10 text-primary"
                        }`}
                      >
                        {cancelled ? "Annulée" : completed ? "Terminée" : "Planifiée"}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(s.dateDebut).toLocaleDateString("fr-FR")}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[13px] font-semibold text-foreground">
                      {s.formation?.titre || "Formation"}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {s.formateurs?.map((f) => `${f.prenom} ${f.nom}`).join(", ") ||
                        "Formateur à définir"}
                      {s.lieu ? ` · ${s.lieu}` : ""}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex items-center gap-3 rounded-xl bg-secondary p-3.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-card text-primary">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[12px] font-semibold text-foreground">
                Synchronisation CNFCPP
              </p>
              <p className="truncate text-[10px] text-muted-foreground">
                Dernier téléversement : aujourd'hui à 07:15
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Upcoming sessions table */}
      <div className="mt-5 overflow-hidden rounded-2xl bg-card shadow-[var(--shadow-soft)]">
        <div className="flex flex-col gap-4 border-b border-border p-5 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold text-foreground">
                Prochaines sessions au Centre de Bizerte
              </h2>
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold text-primary">
                {upcomingSessions.length} programmées
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Affectations des formateurs, présence et conformité des habilitations en direct
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-xl bg-secondary p-1">
              {[
                { key: "all" as const, label: `Toutes (${upcomingSessions.length})` },
                { key: "today" as const, label: `Aujourd'hui (${todaySessions.length})` },
                { key: "week" as const, label: `Cette semaine (${weekSessions.length})` },
              ].map((f) => (
                <button
                  key={f.key}
                  onClick={() => setSessionFilter(f.key)}
                  className={`rounded-lg px-3 py-1.5 text-[11px] font-medium transition-colors ${
                    sessionFilter === f.key
                      ? "bg-card font-semibold text-primary shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrer réf., atelier…"
                className="h-9 w-48 rounded-xl bg-secondary pl-9 pr-3 text-[12px] outline-none placeholder:text-muted-foreground focus:bg-card focus:ring-2 focus:ring-ring/25"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-secondary/60 text-[10px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3 font-semibold">Date & créneau</th>
                <th className="px-4 py-3 font-semibold">Intitulé de la formation</th>
                <th className="px-4 py-3 font-semibold">Formateur référent</th>
                <th className="px-4 py-3 font-semibold">Lieu / Atelier</th>
                <th className="px-4 py-3 font-semibold">Remplissage & statut</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[13px] text-foreground">
              {searchedSessions.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                    Aucune session à venir ne correspond à ce filtre.
                  </td>
                </tr>
              )}
              {searchedSessions.map((s) => {
                const d = new Date(s.dateDebut);
                const count = s.participants?.length || 0;
                const maxCap = s.capaciteMax || s.formation?.capaciteMax || 0;
                const pct = maxCap ? Math.min(100, Math.round((count / maxCap) * 100)) : 0;
                const isToday = d.toDateString() === now.toDateString();
                const trainer = s.formateurs?.[0];
                const trainerName = trainer ? `${trainer.prenom} ${trainer.nom}` : "À définir";
                return (
                  <tr key={s.id} className="transition-colors hover:bg-secondary/40">
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl leading-tight ${
                            isToday ? "bg-primary/10 text-primary" : "bg-secondary text-foreground"
                          }`}
                        >
                          <span className="font-display text-base font-bold">{d.getDate()}</span>
                          <span className="text-[9px] font-bold uppercase tracking-wider">
                            {MONTH_LABELS[d.getMonth()]}
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[12px] font-semibold">
                            {isToday
                              ? "Aujourd'hui"
                              : d.toLocaleDateString("fr-FR", { weekday: "long" })}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {fmtDateShort(s.dateDebut)} – {fmtDateShort(s.dateFin)}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex min-w-[200px] flex-col">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-semibold text-foreground">
                            {s.formation?.titre || "Formation"}
                          </span>
                          {s.formation?.categorie && (
                            <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-bold text-primary">
                              {s.formation.categorie}
                            </span>
                          )}
                        </div>
                        <span className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {s.formation?.type
                            ? `Session ${s.formation.type}`
                            : "Session de formation"}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="grid h-8 w-8 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                          {trainer ? initials(trainerName) : "—"}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[12px] font-medium">{trainerName}</span>
                          <span className="text-[10px] text-muted-foreground">Formateur STEG</span>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                        <span className="grid h-5 w-5 place-items-center rounded bg-secondary text-primary">
                          <BookOpen className="h-3 w-3" />
                        </span>
                        {s.lieu || "À définir"}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex min-w-[130px] flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              pct >= 100
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                : pct >= 60
                                  ? "bg-primary/10 text-primary"
                                  : "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                            }`}
                          >
                            {pct >= 100 ? "Complet" : isToday ? "En cours" : "En attente"}
                          </span>
                          <span className="text-[10px] font-semibold">
                            {count}/{maxCap || "—"} places
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                          <div
                            className={`h-full rounded-full ${
                              pct >= 100
                                ? "bg-emerald-600"
                                : pct >= 60
                                  ? "bg-primary"
                                  : "bg-amber-500"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to="/admin/sessions"
                          title="Feuille d'émargement QR"
                          className="grid h-8 w-8 place-items-center rounded-lg bg-secondary text-muted-foreground transition-all hover:bg-primary hover:text-primary-foreground"
                        >
                          <QrCode className="h-4 w-4" />
                        </Link>
                        <Link
                          to="/admin/sessions"
                          title="Détails de la session"
                          className="grid h-8 w-8 place-items-center rounded-lg bg-secondary text-muted-foreground transition-all hover:bg-secondary-foreground hover:text-background"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-border bg-secondary/30 px-4 py-3">
          <span className="text-[11px] text-muted-foreground">
            Affichage de {searchedSessions.length} sur {upcomingSessions.length} sessions
            programmées
          </span>
          <Link
            to="/admin/sessions"
            className="rounded-lg bg-card px-3 py-1.5 text-[11px] font-semibold text-primary shadow-sm hover:bg-secondary"
          >
            Gérer les sessions
          </Link>
        </div>
      </div>

      <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl bg-amber-50/80 p-5 shadow-[var(--shadow-soft)] md:flex-row md:items-center dark:bg-amber-950/30">
        <div className="flex items-start gap-3.5">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-[15px] font-bold text-amber-950 dark:text-amber-200">
              Rappel réglementaire : surveillez les habilitations arrivant à expiration
            </h3>
            <p className="text-[12px] leading-relaxed text-amber-900/90 dark:text-amber-300/80">
              Pour le District de Bizerte et les postes sources associés. Convocations automatiques
              de recyclage prêtes à l'envoi par SMS / Courriel.
            </p>
          </div>
        </div>
        <Link
          to="/admin/approbations"
          className="shrink-0 whitespace-nowrap rounded-xl bg-amber-600 px-4 py-2 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-amber-700"
        >
          Voir les agents
        </Link>
      </div>

      <div className="mt-5 flex items-center gap-3 rounded-xl bg-card px-5 py-4 shadow-[var(--shadow-soft)]">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent text-primary">
          <Clock className="h-4 w-4" />
        </span>
        <p className="text-[12px] text-muted-foreground">
          Astuce — actualisez vos données à tout moment : les compteurs se mettent à jour
          automatiquement après chaque action.
        </p>
      </div>
    </AdminShell>
  );
}

function fmtDateShort(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" });
}
