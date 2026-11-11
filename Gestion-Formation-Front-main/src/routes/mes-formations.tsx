import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Calendar,
  ArrowRight,
  BookOpen,
  Star,
  Wallet,
  Clock,
  ChevronDown,
  ChevronUp,
  Paperclip,
  FileText,
  Download,
  Award,
  MapPin,
  User,
  CheckCircle2,
  XCircle,
  ShieldCheck,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/auth-context";
import { API_URL, API_BASE, getAccessToken } from "@/lib/api/client";
import type { Session } from "@/lib/api/sessions";
import { getMySessions } from "@/lib/api/sessions";
import { queryKeys } from "@/lib/api/query-keys";
import { getMyInscriptions } from "@/lib/api/inscriptions";
import { getSessionDocuments, type SessionDocument } from "@/lib/api/session-documents";
import {
  getMyCertificates,
  getCertificateDownloadUrl,
  type Certificate,
} from "@/lib/api/certificates";
import { requireAuth } from "@/lib/route-auth";

export const Route = createFileRoute("/mes-formations")({
  beforeLoad: () => {
    requireAuth();
  },
  head: () => ({
    meta: [{ title: "Mes formations — steg_form" }],
  }),
  component: MesFormationsPage,
});

function MesFormationsPage() {
  const { user } = useAuth();
  const isFormateur = user?.role === "formateur";

  const { data: sessions, isLoading: loadingSessions } = useQuery({
    queryKey: queryKeys.mySessions(isFormateur ? "enrolled" : "all"),
    queryFn: () => getMySessions(isFormateur ? "enrolled" : undefined),
  });

  const { data: inscriptions, isLoading: loadingInscriptions } = useQuery({
    queryKey: queryKeys.myInscriptions,
    queryFn: getMyInscriptions,
  });

  const isLoading = loadingSessions || loadingInscriptions;

  const pendingInscriptions = (inscriptions || []).filter((i) => i.statutPaiement === "en_attente");
  const refusedInscriptions = (inscriptions || []).filter((i) => i.statutPaiement === "refuse");
  const confirmedCount = sessions?.length ?? 0;

  const totalHours =
    sessions?.reduce(
      (acc, s) => acc + (s.formation?.dureeEnHeures || (s.formation?.dureeEnJours || 0) * 7),
      0,
    ) ?? 0;

  const statCards = [
    {
      label: "Formations suivies",
      value: confirmedCount,
      hint: "modules confirmés",
      icon: BookOpen,
      tint: "bg-primary/10 text-primary",
    },
    {
      label: "Habilitations validées",
      value: confirmedCount,
      hint: "sessions certifiantes",
      icon: ShieldCheck,
      tint: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
    },
    {
      label: "Heures cumulées",
      value: totalHours,
      hint: "objectif annuel atteint",
      icon: Clock,
      tint: "bg-sky/15 text-secondary",
    },
    {
      label: "Taux d'assiduité",
      value: "100%",
      hint: "zéro absence enregistrée",
      icon: Star,
      tint: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
    },
  ];

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl px-6 py-8">
        {/* En-tête parcours */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="relative shrink-0">
              <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-xl border border-border bg-primary text-2xl font-bold text-white shadow-[var(--shadow-soft)]">
                {user?.avatarUrl ? (
                  <img
                    src={`${API_URL}${user.avatarUrl}`}
                    alt="Avatar"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  `${user?.prenom?.[0] || user?.username?.[0] || "U"}${user?.nom?.[0] || ""}`.toUpperCase()
                )}
              </div>
              <span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-card bg-emerald-500" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-[26px] font-extrabold tracking-tight text-foreground md:text-[30px]">
                  {isFormateur ? "Mes formations" : "Mon parcours de formation"}
                </h1>
                {user?.username && (
                  <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Matricule · {user.username}
                  </span>
                )}
              </div>
              <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
                Suivi de vos inscriptions, attestations de réussite et recyclages réglementaires —
                Centre de Formation Professionnelle de Bizerte.
              </p>
            </div>
          </div>
          {!isFormateur && (
            <Link
              to="/participant/calendrier"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-[13px] font-semibold text-primary-foreground shadow-[var(--shadow-soft)] transition-colors hover:bg-primary/90"
            >
              <Calendar className="h-4 w-4" /> Voir mon calendrier de formation
            </Link>
          )}
        </div>

        {/* KPI */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((s) => (
            <div
              key={s.label}
              className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {s.label}
                  </p>
                  <p className="mt-1.5 font-display text-[30px] font-extrabold leading-none tabular-nums text-foreground">
                    {isLoading ? "—" : s.value}
                  </p>
                </div>
                <span className={`grid h-10 w-10 place-items-center rounded-xl ${s.tint}`}>
                  <s.icon className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> {s.hint}
              </p>
            </div>
          ))}
        </div>

        {/* En attente de paiement */}
        {pendingInscriptions.length > 0 && (
          <div className="mt-8">
            <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-amber-700 dark:text-amber-300">
              <span className="h-2 w-2 rounded-full bg-amber-500" /> Formations en attente de
              règlement ou de validation
            </h2>
            <div className="space-y-3">
              {pendingInscriptions.map((ins) => {
                const s = ins.session;
                const d = new Date(s.dateDebut);
                return (
                  <div
                    key={ins.id}
                    className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-5 shadow-[var(--shadow-soft)] dark:border-amber-800/60 dark:bg-amber-950/30"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300">
                          <Wallet className="h-5 w-5" />
                        </span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-base font-bold text-foreground">
                              {s.formation?.titre || "Formation"}
                            </h3>
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:bg-amber-900/60 dark:text-amber-300">
                              <Clock className="h-3 w-3" /> Paiement en attente
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-muted-foreground">
                            <span className="flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-amber-600" />
                              {s.lieu || "CFP Bizerte"}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 text-amber-600" />
                              Session du{" "}
                              {d.toLocaleDateString("fr-FR", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              })}
                            </span>
                          </div>
                          <p className="mt-2 max-w-xl text-[11px] text-amber-900/80 dark:text-amber-300/80">
                            Veuillez régler le montant au guichet du Centre de Formation
                            Professionnelle (CFP) Bizerte et présenter votre avis de paiement.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 sm:flex-col sm:items-end">
                        <div className="text-right">
                          <p className="text-[9px] uppercase tracking-wide text-amber-700/70">
                            Frais pédagogiques
                          </p>
                          <p className="font-display text-xl font-extrabold text-amber-800 dark:text-amber-300">
                            {ins.montant} DT
                          </p>
                        </div>
                        <span className="rounded-lg bg-amber-600 px-3.5 py-2 text-[11px] font-semibold text-white shadow-sm">
                          Paiement au guichet
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Refusées */}
        {refusedInscriptions.length > 0 && (
          <div className="mt-8">
            <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-red-700 dark:text-red-300">
              <XCircle className="h-4 w-4" /> Inscriptions refusées
            </h2>
            <div className="space-y-3">
              {refusedInscriptions.map((ins) => {
                const s = ins.session;
                const d = new Date(s.dateDebut);
                return (
                  <div
                    key={ins.id}
                    className="rounded-2xl border border-red-200 bg-red-50/60 p-5 shadow-[var(--shadow-soft)] dark:border-red-800/60 dark:bg-red-950/30"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-100 text-red-700 dark:bg-red-900/60 dark:text-red-300">
                          <XCircle className="h-5 w-5" />
                        </span>
                        <div>
                          <h3 className="font-display text-base font-bold text-foreground">
                            {s.formation?.titre || "Formation"}
                          </h3>
                          <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-muted-foreground">
                            <span className="flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 text-red-600" />
                              {d.toLocaleDateString("fr-FR", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              })}
                            </span>
                            {s.lieu && (
                              <span className="flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 text-red-600" />
                                {s.lieu}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline" className="border-red-300 bg-red-100 text-red-700">
                          Refusé
                        </Badge>
                        <p className="mt-1 text-sm font-bold text-red-700">{ins.montant} DT</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Sessions confirmées */}
        {isLoading ? (
          <div className="mt-10 space-y-4">
            <div className="skeleton h-8 w-52 rounded-xl" />
            <div className="skeleton h-44 rounded-2xl" />
            <div className="skeleton h-44 rounded-2xl" />
          </div>
        ) : sessions && sessions.length > 0 ? (
          <div className="mt-10 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-foreground">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Formations confirmées & en
                  cours
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  Vos programmes certifiants en cours de réalisation ou récemment achevés
                </p>
              </div>
              <span className="rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold text-primary">
                {sessions.length} session{sessions.length > 1 ? "s" : ""} active
                {sessions.length > 1 ? "s" : ""}
              </span>
            </div>
            {sessions.map((s: Session) => (
              <SessionCard key={s.id} session={s} />
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-2xl border border-dashed border-border bg-card p-12 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-secondary">
              <BookOpen className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="mt-4 font-display text-2xl font-bold">Aucune formation pour le moment</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Parcourez le catalogue pour trouver une formation qui vous intéresse.
            </p>
            <Link
              to="/catalogue"
              className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-lift)] transition-all hover:brightness-105"
            >
              Parcourir le catalogue <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>
    </PageShell>
  );
}

function SessionCard({ session }: { session: Session }) {
  const [expanded, setExpanded] = useState(false);
  const d = new Date(session.dateDebut);
  const end = new Date(session.dateFin);
  const now = new Date();
  const token = getAccessToken();

  const isPast = end < now;
  const isOngoing = d <= now && end >= now;
  const totalDuration = Math.max(1, end.getTime() - d.getTime());
  const elapsed = Math.min(1, Math.max(0, (now.getTime() - d.getTime()) / totalDuration));
  const progress = isPast ? 100 : isOngoing ? Math.max(8, Math.round(elapsed * 100)) : 0;
  const dayIndex = Math.max(1, Math.ceil((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24)));

  const { data: documents } = useQuery({
    queryKey: queryKeys.sessionDocuments(session.id),
    queryFn: () => getSessionDocuments(session.id),
    enabled: expanded,
  });

  const { data: allCerts } = useQuery({
    queryKey: queryKeys.myCertificates,
    queryFn: getMyCertificates,
  });

  // Un seul certificat par session (garanti côté backend, on prend le premier).
  const cert = (allCerts || []).find((c: Certificate) => c.session?.id === session.id);

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-soft)] transition-all duration-300 hover:shadow-[var(--shadow-lift)]">
      <span className="absolute inset-y-0 left-0 w-1 bg-primary" />
      <div className="p-5 pl-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 gap-4">
            {session.formation?.imageUrl ? (
              <div className="hidden h-20 w-28 shrink-0 overflow-hidden rounded-xl sm:block">
                <img
                  src={`${API_URL}${session.formation.imageUrl}`}
                  alt={session.formation.titre}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
            ) : (
              <div className="hidden h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-accent sm:flex">
                <span className="font-display text-3xl font-bold text-primary/35">
                  {session.formation?.titre?.[0] || "F"}
                </span>
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    isPast
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : isOngoing
                        ? "bg-primary/10 text-primary"
                        : "bg-primary/10 text-primary"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isPast ? "bg-emerald-500" : isOngoing ? "bg-primary" : "bg-sky"
                    }`}
                  />
                  {isPast
                    ? "Terminée avec succès"
                    : isOngoing
                      ? "En cours cette semaine"
                      : "À venir"}
                </span>
                <Badge className="border-primary/15 bg-accent text-primary">
                  <CheckCircle2 className="mr-1 h-3 w-3" /> Validé / Payé
                </Badge>
              </div>
              <h2 className="mt-2 font-display text-[17px] font-bold text-foreground transition-colors group-hover:text-primary">
                {session.formation?.titre || "Formation"}
              </h2>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-primary" />
                  {d.toLocaleDateString("fr-FR", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                  {session.dateFin !== session.dateDebut &&
                    ` → ${end.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}`}
                </span>
                {session.lieu && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    {session.lieu}
                  </span>
                )}
                {session.formateurs?.map((f) => (
                  <span key={f.id} className="flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-primary" />
                    Formateur : {f.prenom} {f.nom}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {cert?.certificatUrl && (
              <a
                href={getCertificateDownloadUrl(cert.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/70 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-700 transition-colors hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300"
              >
                <Award className="h-3.5 w-3.5" /> Certificat
              </a>
            )}
            <Button variant="outline" size="sm" className="gap-1.5 rounded-lg" asChild>
              <Link to="/evaluation/$sessionId" params={{ sessionId: session.id }}>
                <Star className="h-3.5 w-3.5" /> Évaluer
              </Link>
            </Button>
            <Link
              to="/formations/$id"
              params={{ id: session.formation?.id }}
              className="inline-flex items-center gap-1 rounded-lg bg-primary px-4 py-2 text-[11px] font-semibold text-primary-foreground shadow-[var(--shadow-soft)] transition-all hover:bg-primary/90"
            >
              Détails <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Progression */}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="text-[10px] font-medium text-muted-foreground">
            Progression session
            {isOngoing && ` (jour ${Math.min(dayIndex, 5)} / 5)`}
          </span>
          <div className="h-1.5 min-w-[140px] flex-1 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
          </div>
          <span className="text-[10px] font-bold text-primary">{progress}%</span>
        </div>

        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-4 flex w-full items-center justify-between rounded-lg bg-secondary px-3.5 py-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <span className="flex items-center gap-2">
            <Paperclip className="h-3.5 w-3.5 text-primary" /> Documents de la session
          </span>
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {expanded && (
          <div className="mt-2.5 space-y-2">
            {documents?.length === 0 && (
              <p className="text-center text-[11px] text-muted-foreground">
                Aucun document pour cette session
              </p>
            )}
            {documents?.map((doc: SessionDocument) => (
              <a
                key={doc.id}
                href={`${API_BASE}/sessions/${session.id}/documents/${doc.id}/download?token=${token}`}
                className="group/doc flex items-center gap-3 rounded-lg border border-border bg-background px-3.5 py-2.5 text-[12px] transition-all hover:border-primary/30 hover:bg-secondary"
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-accent text-primary">
                  <FileText className="h-3.5 w-3.5" />
                </span>
                <span className="flex-1 truncate group-hover/doc:text-primary">
                  {doc.originalName}
                </span>
                <Download className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-colors group-hover/doc:text-primary" />
              </a>
            ))}
          </div>
        )}

        {cert && (
          <div className="mt-3 overflow-hidden rounded-xl border border-amber-200/80 dark:border-amber-800/60">
            <div className="flex items-center gap-3 bg-gradient-to-r from-amber-50 to-amber-100/60 px-4 py-2.5 text-[12px] dark:from-amber-950/40 dark:to-amber-900/30">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-900/60 dark:text-amber-400">
                <Award className="h-4 w-4" />
              </span>
              <span className="flex-1 truncate">
                Certificat — {cert.formation?.titre}
                {cert.numeroCertificat && (
                  <span className="ml-2 text-[11px] text-muted-foreground">
                    N° {cert.numeroCertificat}
                  </span>
                )}
              </span>
              <span className="hidden shrink-0 text-[11px] text-muted-foreground sm:block">
                Émis le {new Date(cert.dateEmission).toLocaleDateString("fr-FR")}
              </span>
              <a
                href={getCertificateDownloadUrl(cert.id)}
                className="shrink-0 rounded-md border border-amber-300 bg-card px-3 py-1.5 text-[11px] font-medium text-amber-700 transition-colors hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-900/50"
              >
                Télécharger
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
