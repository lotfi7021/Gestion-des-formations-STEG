import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  FileText,
  AlertCircle,
} from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { getMySessions, type Session } from "@/lib/api/sessions";
import { getFormation } from "@/lib/api/formations";
import { queryKeys } from "@/lib/api/query-keys";
import { API_URL } from "@/lib/api/client";
import { requireAuth } from "@/lib/route-auth";
import { DayPicker, DayButton, type DayButtonProps } from "react-day-picker";
import { fr } from "date-fns/locale";
import { addMonths, format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

function formatSessionTime(value: string | null | undefined, fallback: string | Date) {
  return value ? value.slice(0, 5) : format(new Date(fallback), "HH:mm");
}

/**
 * Palette de couleurs pour distinguer les sessions sur le calendrier :
 * chaque session reçoit une couleur différente (cycle sur la palette).
 */
const SESSION_COLORS = [
  { color: "#dc2626", bg: "rgba(220, 38, 38, 0.14)" }, // rouge
  { color: "#2563eb", bg: "rgba(37, 99, 235, 0.14)" }, // bleu
  { color: "#16a34a", bg: "rgba(22, 163, 74, 0.14)" }, // vert
  { color: "#ea580c", bg: "rgba(234, 88, 12, 0.14)" }, // orange
  { color: "#7c3aed", bg: "rgba(124, 58, 237, 0.14)" }, // violet
  { color: "#0d9488", bg: "rgba(13, 148, 136, 0.14)" }, // sarcelle
];

export const Route = createFileRoute("/participant/calendrier")({
  beforeLoad: () => {
    requireAuth(["participant"]);
  },
  component: ParticipantCalendrier,
});

function sessionStatus(s: Session) {
  if (s.isCancelled) return { label: "Annulée", cls: "bg-destructive/10 text-destructive" };
  if (s.isCompleted) return { label: "Terminée", cls: "bg-muted text-muted-foreground" };
  if (new Date(s.dateDebut) > new Date())
    return { label: "À venir", cls: "bg-primary/10 text-primary" };
  if (new Date(s.dateFin) >= new Date())
    return { label: "En cours", cls: "bg-sky/20 text-primary" };
  return { label: "Passée", cls: "bg-secondary text-muted-foreground" };
}

function ParticipantCalendrier() {
  const { data: sessions, isLoading } = useQuery({
    queryKey: queryKeys.mySessions(),
    queryFn: () => getMySessions(),
  });

  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const { data: selectedFormation } = useQuery({
    queryKey: queryKeys.formation(selectedSession?.formation?.id),
    queryFn: () => getFormation(selectedSession!.formation!.id),
    enabled: !!selectedSession?.formation?.id,
  });

  const sessionsForSelectedDate = useMemo(() => {
    if (!sessions || !selectedDate) return [];
    return sessions
      .filter((s: Session) => {
        const sd = new Date(s.dateDebut);
        return (
          sd.getFullYear() === selectedDate.getFullYear() &&
          sd.getMonth() === selectedDate.getMonth() &&
          sd.getDate() === selectedDate.getDate()
        );
      })
      .sort(
        (a: Session, b: Session) =>
          new Date(a.dateDebut).getTime() - new Date(b.dateDebut).getTime(),
      );
  }, [sessions, selectedDate]);

  const upcomingSessions = useMemo(() => {
    if (!sessions) return [];
    const now = new Date();
    return sessions
      .filter((s: Session) => new Date(s.dateDebut) > now && !s.isCancelled)
      .sort(
        (a: Session, b: Session) =>
          new Date(a.dateDebut).getTime() - new Date(b.dateDebut).getTime(),
      );
  }, [sessions]);

  const nextSession = upcomingSessions[0];
  const daysUntilNext = nextSession
    ? Math.max(
        0,
        Math.ceil((new Date(nextSession.dateDebut).getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
      )
    : 0;
  const totalSessions = sessions?.length ?? 0;
  const upcomingCount = upcomingSessions.length;

  /**
   * Map « clé jour (yyyy-mm-dd) » → couleurs des sessions qui couvrent ce jour.
   * Utilisée pour afficher les pastilles dans les cases du calendrier.
   */
  const daySessionsMap = useMemo(() => {
    const map = new Map<string, string[]>();
    if (!sessions) return map;
    sessions.forEach((s: Session, idx: number) => {
      const color = SESSION_COLORS[idx % SESSION_COLORS.length].color;
      const start = new Date(s.dateDebut);
      const end = new Date(s.dateFin);
      const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const last = new Date(end.getFullYear(), end.getMonth(), end.getDate());
      // Garde-fou : 60 jours max par session pour éviter une boucle infinie
      for (let i = 0; i < 60 && cur <= last; i++) {
        const key = `${cur.getFullYear()}-${cur.getMonth()}-${cur.getDate()}`;
        const dots = map.get(key) ?? [];
        if (dots.length < 3) dots.push(color);
        map.set(key, dots);
        cur.setDate(cur.getDate() + 1);
      }
    });
    return map;
  }, [sessions]);

  /**
   * Case de jour personnalisée : numéro + pastilles colorées des sessions.
   */
  const CalendarDayButton = useMemo(() => {
    const dotsMap = daySessionsMap;
    return function CalendarDayButton({ day, modifiers, ...props }: DayButtonProps) {
      const key = `${day.date.getFullYear()}-${day.date.getMonth()}-${day.date.getDate()}`;
      const dots = modifiers.outside ? [] : (dotsMap.get(key) ?? []);
      return (
        <DayButton
          day={day}
          modifiers={modifiers}
          {...props}
          className={`${props.className ?? ""} ${
            modifiers.selected
              ? "bg-primary text-primary-foreground shadow-[var(--shadow-glow)] hover:bg-primary"
              : ""
          }`}
        >
          <span className="flex flex-col items-center gap-1 leading-none">
            <span>{day.date.getDate()}</span>
            <span className="flex h-1.5 items-center gap-[3px]">
              {dots.map((color, i) => (
                <span
                  key={i}
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: modifiers.selected ? "#ffffff" : color }}
                />
              ))}
            </span>
          </span>
        </DayButton>
      );
    };
  }, [daySessionsMap]);

  return (
    <PageShell>
      <div className="mx-auto max-w-7xl px-6 py-8">
        {/* Bandeau */}
        <section className="relative overflow-hidden rounded-3xl bg-primary px-6 py-7 text-primary-foreground shadow-[var(--shadow-lift)] sm:px-8 sm:py-8">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-28 right-24 h-56 w-56 rounded-full bg-white/5"
          />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em]">
                <Calendar className="h-3 w-3" /> Espace participant · Planning
              </span>
              <h1 className="mt-4 font-display text-[28px] font-extrabold leading-tight tracking-tight sm:text-[34px]">
                Mon calendrier de formation
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-primary-foreground/80">
                Retrouvez vos sessions au CFP Bizerte, repérez vos prochaines dates et ouvrez le
                détail de chaque session.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold backdrop-blur">
                {totalSessions} sessions
              </span>
              <span className="rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold backdrop-blur">
                {upcomingCount} à venir
              </span>
            </div>
          </div>
        </section>

        {/* Barre d'outils */}
        <section className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-soft)]">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center rounded-xl bg-secondary p-1">
                <button
                  type="button"
                  onClick={() => setCurrentMonth(addMonths(currentMonth, -1))}
                  className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-card hover:text-primary"
                  aria-label="Mois précédent"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="min-w-36 px-3 text-center text-sm font-bold capitalize text-foreground">
                  {format(currentMonth, "MMMM yyyy", { locale: fr })}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                  className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-card hover:text-primary"
                  aria-label="Mois suivant"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  const today = new Date();
                  setCurrentMonth(today);
                  setSelectedDate(today);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-secondary px-3.5 text-xs font-semibold text-primary transition-colors hover:bg-accent"
              >
                <Calendar className="h-3.5 w-3.5" /> Aujourd'hui
              </button>
            </div>
            <div className="flex items-center justify-between gap-3 lg:justify-end">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-[11px] font-semibold text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                {totalSessions} sessions actives
              </span>
              <Link
                to="/mes-formations"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-semibold text-primary transition-colors hover:bg-secondary"
              >
                Mes formations <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {isLoading ? (
          <div className="mt-12 flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <section className="mt-6 grid items-start gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] sm:p-6">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <h2 className="font-display text-lg font-bold tracking-tight text-foreground">
                      Planning mensuel
                    </h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Vos sessions de formation au CFP Bizerte
                    </p>
                  </div>
                  <span className="rounded-xl bg-secondary px-3 py-1 text-[11px] font-semibold text-primary">
                    {totalSessions} session{totalSessions > 1 ? "s" : ""}
                  </span>
                </div>
                <div>
                  <DayPicker
                    mode="single"
                    selected={selectedDate}
                    onSelect={setSelectedDate}
                    month={currentMonth}
                    onMonthChange={setCurrentMonth}
                    locale={fr}
                    showOutsideDays={false}
                    hideNavigation
                    className="w-full"
                    classNames={{
                      root: "w-full",
                      months: "flex flex-col",
                      month: "flex flex-col gap-2",
                      month_caption: "hidden",
                      nav: "hidden",
                      table: "w-full border-collapse",
                      weekdays: "flex",
                      weekday:
                        "flex-1 text-center text-[10px] font-bold uppercase tracking-wider text-muted-foreground py-2",
                      week: "flex",
                      day: "flex-1 text-center p-0.5",
                      day_button:
                        "relative flex h-12 w-full flex-col items-center justify-center rounded-xl text-sm font-semibold text-foreground transition-colors hover:bg-secondary",
                      outside: "text-muted-foreground opacity-40",
                      disabled: "text-muted-foreground opacity-40",
                    }}
                    components={{
                      DayButton: CalendarDayButton,
                      Chevron: ({ orientation }) => {
                        if (orientation === "left") return <ChevronLeft className="h-4 w-4" />;
                        return <ChevronRight className="h-4 w-4" />;
                      },
                    }}
                  />
                </div>

                {/* Légende : une couleur par session */}
                {sessions && sessions.length > 0 && (
                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-foreground">
                      Légende :
                    </span>
                    {sessions.slice(0, SESSION_COLORS.length).map((s: Session, idx: number) => (
                      <span
                        key={s.id}
                        className="flex max-w-full items-center gap-1.5 text-[11px] text-muted-foreground"
                      >
                        <span
                          className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: SESSION_COLORS[idx % SESSION_COLORS.length].color,
                          }}
                          aria-hidden
                        />
                        <span className="truncate">{s.formation?.titre || "Session"}</span>
                      </span>
                    ))}
                    {sessions.length > SESSION_COLORS.length && (
                      <span className="text-[11px] text-muted-foreground/70">
                        + {sessions.length - SESSION_COLORS.length} autre(s)
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-5 lg:col-span-5">
              {nextSession && (
                <div className="relative overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground shadow-[var(--shadow-lift)]">
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full border border-white/10"
                  />
                  <div className="relative">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider">
                        <Sparkles className="h-3 w-3" /> Prochaine session
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary-foreground/80">
                        <Clock className="h-3.5 w-3.5" /> Dans {daysUntilNext} j
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-xl font-bold leading-snug">
                      {nextSession.formation?.titre || "Session"}
                    </h3>
                    <div className="mt-4 space-y-2 rounded-2xl bg-white/10 p-3.5 text-xs backdrop-blur-sm">
                      <p className="flex items-center gap-2.5">
                        <Calendar className="h-4 w-4 shrink-0 text-primary-foreground/80" />
                        <span className="font-semibold capitalize">
                          {format(new Date(nextSession.dateDebut), "EEEE d MMMM yyyy", {
                            locale: fr,
                          })}
                        </span>
                      </p>
                      <p className="flex items-center gap-2.5">
                        <Clock className="h-4 w-4 shrink-0 text-primary-foreground/80" />
                        <span>
                          {formatSessionTime(nextSession.heureDebut, nextSession.dateDebut)} -{" "}
                          {formatSessionTime(nextSession.heureFin, nextSession.dateFin)}
                        </span>
                      </p>
                      <p className="flex items-center gap-2.5">
                        <MapPin className="h-4 w-4 shrink-0 text-primary-foreground/80" />
                        <span>{nextSession.lieu || "Lieu à confirmer"}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedSession(nextSession)}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-card px-4 py-2.5 text-sm font-bold text-primary transition-colors hover:bg-secondary"
                    >
                      Détails de la session <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              <div className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] sm:p-6">
                <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
                  <div className="flex items-start gap-2.5">
                    <span className="relative mt-1.5 flex h-2.5 w-2.5 shrink-0">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/50" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary" />
                    </span>
                    <div>
                      <h3 className="font-display text-base font-bold tracking-tight text-foreground">
                        Sessions du jour sélectionné
                      </h3>
                      <p className="mt-0.5 text-xs capitalize text-muted-foreground">
                        {selectedDate
                          ? format(selectedDate, "EEEE d MMMM yyyy", { locale: fr })
                          : "Sélectionnez une date"}{" "}
                        · {sessionsForSelectedDate.length} session
                        {sessionsForSelectedDate.length > 1 ? "s" : ""}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-secondary px-2.5 py-1 text-[10px] font-bold text-primary">
                    {sessionsForSelectedDate.length} module
                    {sessionsForSelectedDate.length > 1 ? "s" : ""}
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {sessionsForSelectedDate.length === 0 && (
                    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-secondary/30 p-9 text-center">
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                        <Calendar className="h-5 w-5" />
                      </span>
                      <p className="mt-3 text-sm font-medium text-foreground">
                        Aucune session ce jour
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Choisissez une autre date dans le calendrier.
                      </p>
                    </div>
                  )}

                  {sessionsForSelectedDate.map((s: Session) => {
                    const status = sessionStatus(s);
                    const count = s.participants?.length ?? 0;
                    const pct = s.capaciteMax ? Math.round((count / s.capaciteMax) * 100) : 0;

                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedSession(s)}
                        className="w-full rounded-2xl border border-border bg-secondary/40 p-4 text-left transition-all hover:border-primary/30 hover:bg-card hover:shadow-[var(--shadow-soft)]"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <span
                              className={`inline-flex rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${status.cls}`}
                            >
                              {status.label}
                            </span>
                            <h4 className="mt-1.5 truncate font-display text-[15px] font-bold leading-snug text-foreground">
                              {s.formation?.titre || "Formation"}
                            </h4>
                          </div>
                          <span className="shrink-0 rounded-lg bg-card px-2.5 py-1 text-[10px] font-bold text-primary shadow-[var(--shadow-soft)]">
                            {s.formation?.type || "Session"}
                          </span>
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] text-muted-foreground">
                          <span className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" />
                            {formatSessionTime(s.heureDebut, s.dateDebut)} -{" "}
                            {formatSessionTime(s.heureFin, s.dateFin)}
                          </span>
                          <span className="flex min-w-0 items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{s.lieu || "Non défini"}</span>
                          </span>
                        </div>

                        {!!s.capaciteMax && (
                          <div className="mt-3 space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-muted-foreground">
                                Inscrits :{" "}
                                <strong className="font-semibold text-foreground">
                                  {count} / {s.capaciteMax}
                                </strong>
                              </span>
                              <span
                                className={`font-semibold ${
                                  pct >= 100
                                    ? "text-rose-600"
                                    : pct >= 90
                                      ? "text-amber-600"
                                      : "text-primary"
                                }`}
                              >
                                {pct}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                              <div
                                className={`h-full rounded-full ${
                                  pct >= 100
                                    ? "bg-rose-500"
                                    : pct >= 90
                                      ? "bg-amber-500"
                                      : "bg-primary"
                                }`}
                                style={{ width: `${Math.min(pct, 100)}%` }}
                              />
                            </div>
                          </div>
                        )}

                        <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-2.5">
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Users className="h-3.5 w-3.5" /> {count} inscrit
                            {count !== 1 ? "s" : ""}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                            Voir le détail <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        )}
      </div>

      <Dialog open={!!selectedSession} onOpenChange={() => setSelectedSession(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0">
          {selectedSession &&
            (() => {
              const s = selectedSession;
              const f = selectedFormation || s.formation;
              const status = sessionStatus(s);
              return (
                <>
                  <div className="relative h-40 w-full overflow-hidden bg-primary">
                    {f?.imageUrl && (
                      <img
                        src={`${API_URL}${f.imageUrl}`}
                        alt={f.titre}
                        className="h-full w-full object-cover opacity-40"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/40 to-transparent" />
                    <div className="absolute bottom-4 left-6 right-6">
                      <div className="flex flex-wrap gap-2">
                        <Badge className="border-transparent bg-card/90 text-foreground backdrop-blur">
                          {f?.categorie || "Général"}
                        </Badge>
                        {f?.type && (
                          <Badge
                            variant="outline"
                            className="capitalize border-white/40 bg-black/10 text-white backdrop-blur"
                          >
                            {f.type}
                          </Badge>
                        )}
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur ${status.cls}`}
                        >
                          {status.label}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6 px-6 pb-6 pt-2">
                    <DialogHeader className="text-left">
                      <DialogTitle className="font-display text-2xl font-extrabold leading-tight">
                        {f?.titre || "Formation"}
                      </DialogTitle>
                    </DialogHeader>

                    <div className="grid grid-cols-3 gap-3">
                      {[
                        {
                          label: "Niveau",
                          value: f?.type
                            ? String(f.type).charAt(0).toUpperCase() + String(f.type).slice(1)
                            : "—",
                        },
                        {
                          label: "Durée",
                          value: f?.dureeEnJours
                            ? `${f.dureeEnJours} jour${f.dureeEnJours > 1 ? "s" : ""}`
                            : "—",
                        },
                        { label: "Tarif", value: f?.tarif ? `${f.tarif} DT` : "Sur devis" },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="rounded-xl border border-border bg-secondary/40 p-3 text-center"
                        >
                          <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                            {item.label}
                          </div>
                          <div className="mt-1 text-sm font-semibold">{item.value}</div>
                        </div>
                      ))}
                    </div>

                    {[
                      { title: "Description", body: f?.description },
                      { title: "Objectifs", body: f?.objectifs },
                      { title: "Prérequis", body: f?.prerequis },
                      { title: "Programme", body: f?.programme },
                    ]
                      .filter((sec) => sec.body)
                      .map((sec) => (
                        <div key={sec.title}>
                          <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-primary">
                            {sec.title === "Description" ? (
                              <FileText className="h-3.5 w-3.5" />
                            ) : (
                              <AlertCircle className="h-3.5 w-3.5" />
                            )}
                            {sec.title}
                          </h4>
                          <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-line">
                            {sec.body}
                          </p>
                        </div>
                      ))}

                    {(f?.supportsFormation?.length ?? 0) > 0 && (
                      <div>
                        <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-primary">
                          <FileText className="h-3.5 w-3.5" /> Fichiers de la formation
                        </h4>
                        <div className="space-y-1.5">
                          {f.supportsFormation!.map((file, i: number) => (
                            <a
                              key={i}
                              href={`${API_URL}${file.url}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-2.5 text-sm transition-colors hover:border-primary/30 hover:bg-primary/5"
                            >
                              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                                <FileText className="h-4 w-4" />
                              </span>
                              <span className="truncate flex-1 group-hover:text-primary">
                                {file.nom}
                              </span>
                              <span className="text-xs uppercase text-muted-foreground">
                                {file.type}
                              </span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="overflow-hidden rounded-2xl border border-primary/20">
                      <div className="bg-primary px-4 py-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-primary-foreground">
                          Détails de la session
                        </h4>
                      </div>
                      <div className="space-y-3 bg-card p-4 text-sm">
                        {[
                          {
                            icon: Calendar,
                            text: `${format(new Date(s.dateDebut), "d MMMM yyyy", { locale: fr })} — ${format(new Date(s.dateFin), "d MMMM yyyy", { locale: fr })}`,
                          },
                          {
                            icon: Clock,
                            text: `${formatSessionTime(s.heureDebut, s.dateDebut)} — ${formatSessionTime(s.heureFin, s.dateFin)}`,
                          },
                          { icon: MapPin, text: s.lieu || "Non défini" },
                          {
                            icon: Users,
                            text: `${s.participants?.length || 0} participant${s.participants?.length !== 1 ? "s" : ""}${s.capaciteMax ? ` / ${s.capaciteMax} max` : ""}`,
                          },
                        ].map(({ icon: Icon, text }) => (
                          <div key={text} className="flex items-center gap-3">
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                              <Icon className="h-4 w-4" />
                            </span>
                            <span className="text-muted-foreground">{text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              );
            })()}
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}
