import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  Clock,
  Loader2,
  ArrowUpRight,
  FileText,
  Upload,
  Download,
  ChevronDown,
  ChevronUp,
  Paperclip,
  Trash2,
  Users,
  GraduationCap,
  CalendarDays,
  MapPin,
  BookOpen,
  Mail,
  User,
} from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { API_URL, API_BASE, getAccessToken } from "@/lib/api/client";
import { getMySessions, type Session } from "@/lib/api/sessions";
import { queryKeys } from "@/lib/api/query-keys";
import { requireAuth } from "@/lib/route-auth";
import { useAuth } from "@/contexts/auth-context";
import {
  getSessionDocuments,
  uploadSessionDocument,
  deleteSessionDocument,
  type SessionDocument,
} from "@/lib/api/session-documents";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";

export const Route = createFileRoute("/formateur/dashboard")({
  beforeLoad: () => {
    requireAuth(["formateur"]);
  },
  component: FormateurDashboard,
});

function FormateurDashboard() {
  const { user } = useAuth();
  const { data: mesSessions, isLoading } = useQuery({
    queryKey: queryKeys.mySessions(),
    queryFn: () => getMySessions(),
  });

  const [filter, setFilter] = useState<"all" | "upcoming" | "past">("all");

  const totalParticipants =
    mesSessions?.reduce((acc: number, s: Session) => acc + (s.participants?.length || 0), 0) ?? 0;

  const now = new Date();
  const isPastSession = (s: Session) => s.isCompleted || new Date(s.dateFin) < now;
  const upcomingCount = mesSessions?.filter((s) => new Date(s.dateDebut) > now).length ?? 0;
  const pastCount = mesSessions?.filter(isPastSession).length ?? 0;
  const nextSession = mesSessions
    ?.filter((s) => new Date(s.dateDebut) > now)
    .sort((a, b) => new Date(a.dateDebut).getTime() - new Date(b.dateDebut).getTime())[0];

  const filtered = (mesSessions ?? []).filter((s) => {
    if (filter === "upcoming") return new Date(s.dateDebut) > now;
    if (filter === "past") return isPastSession(s);
    return true;
  });

  // Sessions en cours / à venir d'abord (les plus proches), historique ensuite (le plus récent en premier)
  const sortForDisplay = (a: Session, b: Session) => {
    const nowMs = now.getTime();
    const aEnd = new Date(a.dateFin).getTime();
    const bEnd = new Date(b.dateFin).getTime();
    const aActive = !a.isCancelled && aEnd >= nowMs;
    const bActive = !b.isCancelled && bEnd >= nowMs;
    if (aActive !== bActive) return aActive ? -1 : 1;
    if (aActive) return new Date(a.dateDebut).getTime() - new Date(b.dateDebut).getTime();
    return bEnd - aEnd;
  };
  const sortedFiltered = [...filtered].sort(sortForDisplay);

  const filters = [
    { key: "all" as const, label: "Toutes les sessions", count: mesSessions?.length ?? 0 },
    { key: "upcoming" as const, label: "À venir", count: upcomingCount },
    { key: "past" as const, label: "Passées", count: pastCount },
  ];

  const kpis = [
    {
      label: "Sessions animées",
      value: mesSessions?.length ?? 0,
      hint: "Interventions au total",
      icon: BookOpen,
      tint: "bg-primary/10 text-primary",
    },
    {
      label: "À venir",
      value: upcomingCount,
      hint: nextSession
        ? `Prochaine le ${new Date(nextSession.dateDebut).toLocaleDateString("fr-FR")}`
        : "Aucune session planifiée",
      icon: CalendarDays,
      tint: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
    },
    {
      label: "Passées",
      value: pastCount,
      hint: "Sessions déjà animées",
      icon: Clock,
      tint: "bg-secondary text-muted-foreground",
    },
    {
      label: "Participants",
      value: totalParticipants,
      hint: "Apprenants cumulés",
      icon: Users,
      tint: "bg-sky/15 text-primary",
    },
  ];

  return (
    <PageShell>
      <div className="mx-auto max-w-7xl px-6 py-8">
        {/* Bandeau profil formateur */}
        <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="relative shrink-0">
              <div className="grid h-16 w-16 place-items-center overflow-hidden rounded-xl bg-primary font-display text-xl font-bold text-white">
                {`${user?.prenom?.[0] || ""}${user?.nom?.[0] || user?.username?.[0] || "F"}`.toUpperCase()}
              </div>
              <span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-card bg-emerald-500" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-[26px] font-extrabold tracking-tight text-foreground md:text-[30px]">
                  {user?.prenom ? `${user.prenom} ${user.nom ?? ""}`.trim() : "Espace formateur"}
                </h1>
                <span className="rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                  Formateur certifié
                </span>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5 text-primary" /> CFP Bizerte · Pôle
                  ingénierie pédagogique
                </span>
                {user?.email && (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-primary" /> {user.email}
                  </span>
                )}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              to="/formateur/calendrier"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2.5 text-[13px] font-semibold text-muted-foreground transition-colors hover:border-primary/30 hover:text-primary"
            >
              <CalendarDays className="h-4 w-4" /> Calendrier
            </Link>
            <Link
              to="/profil"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2.5 text-[13px] font-semibold text-muted-foreground transition-colors hover:border-primary/30 hover:text-primary"
            >
              <User className="h-4 w-4" /> Mon profil
            </Link>
            <Link
              to="/mes-formations"
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-[13px] font-semibold text-primary-foreground shadow-[var(--shadow-soft)] transition-colors hover:bg-primary/90"
            >
              Mes formations <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* KPI */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((k) => (
            <div
              key={k.label}
              className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {k.label}
                  </p>
                  <p className="mt-1.5 font-display text-[30px] font-extrabold leading-none tabular-nums text-foreground">
                    {k.value}
                  </p>
                </div>
                <span className={`grid h-10 w-10 place-items-center rounded-xl ${k.tint}`}>
                  <k.icon className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-[11px] text-muted-foreground">{k.hint}</p>
            </div>
          ))}
        </div>

        {/* Filtres */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-[var(--shadow-soft)]">
          <div className="flex flex-wrap gap-1.5">
            {filters.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  filter === f.key
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-primary"
                }`}
              >
                {f.label}
                <span className="ml-1.5 opacity-60">{f.count}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {filtered.length} session{filtered.length > 1 ? "s" : ""} affichée
            {filtered.length > 1 ? "s" : ""}
          </p>
        </div>

        {isLoading ? (
          <div className="mt-12 flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-border bg-card p-12 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-secondary">
              <Calendar className="h-7 w-7 text-muted-foreground" />
            </span>
            <p className="mt-4 text-sm text-muted-foreground">Aucune session pour le moment</p>
            <Link
              to="/catalogue"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-soft)] transition-all hover:brightness-105"
            >
              Voir le catalogue <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {sortedFiltered.map((s: Session) => (
              <SessionCard key={s.id} session={s} />
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}

function SessionCard({ session }: { session: Session }) {
  const [expanded, setExpanded] = useState(false);
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();

  const { data: documents } = useQuery({
    queryKey: queryKeys.sessionDocuments(session.id),
    queryFn: () => getSessionDocuments(session.id),
    enabled: expanded,
  });

  const deleteMutation = useMutation({
    mutationFn: (docId: string) => deleteSessionDocument(session.id, docId),
    onSuccess: () => {
      toast.success("Document supprimé");
      queryClient.invalidateQueries({ queryKey: queryKeys.sessionDocuments(session.id) });
    },
    onError: (err: Error) => {
      toast.error(err instanceof Error ? err.message : "Erreur lors de la suppression");
    },
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await uploadSessionDocument(session.id, file);
      toast.success("Document ajouté");
      queryClient.invalidateQueries({ queryKey: queryKeys.sessionDocuments(session.id) });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur lors de l'upload");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const registered = session.participants?.length || 0;
  const capacity = session.capaciteMax || 0;
  const fillPct = capacity > 0 ? Math.min(100, Math.round((registered / capacity) * 100)) : 0;
  const now = new Date();
  const isUpcoming = new Date(session.dateDebut) > now;
  const isOngoing =
    !session.isCompleted && !session.isCancelled && new Date(session.dateFin) >= now && !isUpcoming;

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[var(--shadow-lift)]">
      <div className="relative h-32 overflow-hidden">
        {session.formation?.imageUrl ? (
          <img
            src={`${API_URL}${session.formation.imageUrl}`}
            alt={session.formation.titre}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-primary/10">
            <span className="font-display text-4xl font-bold text-primary/25">
              {session.formation?.titre?.[0] || "F"}
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-slate-950/10 to-transparent" />
        <span className="absolute left-3 top-3 rounded-full bg-card/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary backdrop-blur">
          {session.formation?.type || "Formation"}
        </span>
        {session.isCancelled ? (
          <span className="absolute right-3 top-3 rounded-full bg-destructive/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur">
            Annulée
          </span>
        ) : session.isCompleted ? (
          <span className="absolute right-3 top-3 rounded-full bg-card/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground backdrop-blur">
            Terminée
          </span>
        ) : isUpcoming ? (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-500/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-white" /> À venir
          </span>
        ) : isOngoing ? (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-sky/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-white" /> En cours
          </span>
        ) : (
          <span className="absolute right-3 top-3 rounded-full bg-card/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground backdrop-blur">
            Passée
          </span>
        )}
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-lg bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
          <Calendar className="h-3 w-3" />
          {new Date(session.dateDebut).toLocaleDateString("fr-FR")}
        </span>
        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-lg bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
          <Users className="h-3 w-3" /> {registered}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-[15px] font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
          {session.formation?.titre || "Formation"}
        </h3>

        <div className="mt-2.5 space-y-1.5 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="grid h-6 w-6 place-items-center rounded-md bg-accent text-primary">
              <CalendarDays className="h-3.5 w-3.5" />
            </span>
            Du {new Date(session.dateDebut).toLocaleDateString("fr-FR")} au{" "}
            {new Date(session.dateFin).toLocaleDateString("fr-FR")}
          </div>
          <div className="flex items-center gap-2">
            <span className="grid h-6 w-6 place-items-center rounded-md bg-accent text-primary">
              <MapPin className="h-3.5 w-3.5" />
            </span>
            {session.lieu || "Lieu non défini"}
            {session.salle && ` · ${session.salle}`}
          </div>
        </div>

        {capacity > 0 && (
          <div className="mt-3">
            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
              <span>Effectif</span>
              <span className="font-semibold text-foreground">
                {registered}/{capacity}
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
              <div
                className={`h-full rounded-full ${fillPct >= 90 ? "bg-amber-500" : "bg-primary"}`}
                style={{ width: `${fillPct}%` }}
              />
            </div>
          </div>
        )}

        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-4 flex w-full items-center justify-between rounded-lg bg-secondary px-3.5 py-2 text-[11px] font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <span className="flex items-center gap-2">
            <Paperclip className="h-3.5 w-3.5 text-primary" /> Supports de cours
          </span>
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {expanded && (
          <div className="mt-3 space-y-2.5">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border px-3 py-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-secondary hover:text-foreground">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Upload..." : "Ajouter un document"}
              <input
                type="file"
                className="hidden"
                onChange={handleUpload}
                disabled={uploading}
                accept=".pdf,.ppt,.pptx,.doc,.docx,.jpg,.jpeg,.png,.webp,.gif"
              />
            </label>

            {documents?.length === 0 && (
              <p className="text-center text-[11px] text-muted-foreground">Aucun document</p>
            )}

            {documents?.map((doc: SessionDocument) => {
              const token = getAccessToken();
              return (
                <div
                  key={doc.id}
                  className="group/doc flex items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2 text-[11px] transition-colors hover:bg-secondary"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <a
                    href={`${API_BASE}/sessions/${session.id}/documents/${doc.id}/download?token=${token}`}
                    className="flex flex-1 items-center gap-2 truncate"
                  >
                    <span className="truncate">{doc.originalName}</span>
                    <Download className="h-3 w-3 shrink-0 text-muted-foreground" />
                  </a>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <button
                        type="button"
                        disabled={deleteMutation.isPending}
                        aria-label={`Supprimer ${doc.originalName}`}
                        title="Supprimer"
                        className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Supprimer ce document ?</AlertDialogTitle>
                        <AlertDialogDescription>
                          « {doc.originalName} » sera définitivement supprimé. Les participants ne
                          pourront plus le télécharger.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Annuler</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => deleteMutation.mutate(doc.id)}
                          className="bg-destructive text-white hover:bg-destructive/90"
                        >
                          Supprimer
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
