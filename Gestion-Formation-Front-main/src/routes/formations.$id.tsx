import { createFileRoute, Link, useNavigate, notFound } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/auth-context";
import {
  Calendar,
  MapPin,
  Users,
  Star,
  Wallet,
  Target,
  ClipboardList,
  CircleHelp,
  ArrowLeft,
  CheckCircle2,
  Hourglass,
  BadgeCheck,
  Clock,
  ShieldCheck,
  GraduationCap,
  Phone,
  Mail,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { getFormation } from "@/lib/api/formations";
import { queryKeys } from "@/lib/api/query-keys";
import { API_URL } from "@/lib/api/client";
import { enrollInSession } from "@/lib/api/sessions";
import { FormationAiAssistant } from "@/components/formation-ai-assistant";
import { requireAuth } from "@/lib/route-auth";

export const Route = createFileRoute("/formations/$id")({
  beforeLoad: () => {
    requireAuth();
  },
  component: FormationPage,
});

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function FormationPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [paymentDialog, setPaymentDialog] = useState<{ sessionId: string; montant: number } | null>(
    null,
  );

  const { data: formation, isLoading } = useQuery({
    queryKey: queryKeys.formation(id),
    queryFn: () => getFormation(id),
  });

  const enrollMutation = useMutation({
    mutationFn: (sessionId: string) => enrollInSession(sessionId),
    onSuccess: () => {
      toast.success("Inscription soumise !");
      queryClient.invalidateQueries({ queryKey: queryKeys.formation(id) });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erreur lors de l'inscription");
    },
  });

  if (isLoading) {
    return (
      <PageShell>
        <div className="mx-auto max-w-[1440px] px-6 pt-8">
          <div className="skeleton h-5 w-48 rounded-lg" />
          <div className="mt-6 grid gap-8 lg:grid-cols-12">
            <div className="skeleton aspect-[16/10] rounded-2xl lg:col-span-8" />
            <div className="space-y-4 lg:col-span-4">
              <div className="skeleton h-4 w-28 rounded-lg" />
              <div className="skeleton h-12 w-full rounded-xl" />
              <div className="skeleton h-24 w-full rounded-xl" />
              <div className="skeleton h-20 w-full rounded-xl" />
            </div>
          </div>
        </div>
      </PageShell>
    );
  }

  if (!formation) throw notFound();

  const sessions = formation.sessions || [];

  const handleEnroll = (sessionId: string, montant: number) => {
    if (!user) {
      navigate({ to: "/connexion" });
      return;
    }
    if (user.role !== "participant" && user.role !== "formateur") {
      toast.error("Seuls les participants et formateurs peuvent s'inscrire.");
      return;
    }
    setPaymentDialog({ sessionId, montant });
  };

  const confirmEnroll = () => {
    if (!paymentDialog) return;
    enrollMutation.mutate(paymentDialog.sessionId);
    setPaymentDialog(null);
  };

  const sections = [
    { title: "Description", body: formation.description, icon: ClipboardList },
    { title: "Objectifs", body: formation.objectifs, icon: Target },
    { title: "Prérequis", body: formation.prerequis, icon: CircleHelp },
    { title: "Programme", body: formation.programme, icon: ClipboardList },
  ].filter((sec) => sec.body);

  const typeLabel = formation.type
    ? String(formation.type).charAt(0).toUpperCase() + String(formation.type).slice(1)
    : "Catalogue";

  return (
    <PageShell>
      <section className="mx-auto max-w-[1440px] px-6 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <nav className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
            <Link to="/" className="transition-colors hover:text-primary">
              Accueil
            </Link>
            <ChevronRight className="h-3 w-3" />
            <Link to="/catalogue" className="transition-colors hover:text-primary">
              Catalogue opérationnel
            </Link>
            <ChevronRight className="h-3 w-3" />
            <span>{formation.categorie || "Formations"}</span>
            <ChevronRight className="h-3 w-3" />
            <span className="max-w-[220px] truncate font-medium text-foreground">
              {formation.titre}
            </span>
          </nav>
          <span className="text-[11px] font-semibold text-muted-foreground">
            RÉF. INTERNE · {id.slice(0, 8).toUpperCase()}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
            <ShieldCheck className="h-3.5 w-3.5" /> Formation habilitante STEG
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-[10px] font-semibold text-muted-foreground">
            <BadgeCheck className="h-3.5 w-3.5 text-primary" /> Agrément CNFCPP
          </span>
          {formation.dureeEnJours ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-[10px] font-semibold text-muted-foreground">
              <Clock className="h-3.5 w-3.5 text-primary" /> {formation.dureeEnJours} jour
              {formation.dureeEnJours > 1 ? "s" : ""}
            </span>
          ) : null}
          <Link
            to="/catalogue"
            className="ml-auto inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" /> Retour au catalogue
          </Link>
        </div>

        <h1 className="mt-3 max-w-4xl font-display text-[30px] font-extrabold leading-tight tracking-tight text-foreground md:text-[38px]">
          {formation.titre}
        </h1>
        <p className="mt-2 max-w-3xl text-[13px] leading-relaxed text-muted-foreground">
          {formation.description}
        </p>
      </section>

      <section className="mx-auto max-w-[1440px] px-6 pt-6">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div className="group relative aspect-[16/9] overflow-hidden rounded-2xl border border-border shadow-[var(--shadow-soft)]">
              {formation.imageUrl ? (
                <img
                  src={`${API_URL}${formation.imageUrl}`}
                  alt={formation.titre}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-primary/10">
                  <div className="paper-grain absolute inset-0 opacity-40" />
                  <span className="relative font-display text-6xl font-bold text-primary/20">
                    {formation.titre[0]}
                  </span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <Badge className="border-transparent bg-card/95 text-primary shadow-sm backdrop-blur">
                  {formation.categorie || "Général"}
                </Badge>
                <Badge className="border-transparent bg-primary text-primary-foreground shadow-sm">
                  {typeLabel}
                </Badge>
              </div>
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/40 px-2.5 py-1 backdrop-blur">
                  <MapPin className="h-3.5 w-3.5" /> Campus CFP Bizerte
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/40 px-2.5 py-1 backdrop-blur">
                  <GraduationCap className="h-3.5 w-3.5" /> Attestation certifiée
                </span>
              </div>
            </div>

            {sections.length > 0 && (
              <div className="grid gap-4 md:grid-cols-2">
                {sections.map((sec) => (
                  <div
                    key={sec.title}
                    className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]"
                  >
                    <h3 className="flex items-center gap-2.5 font-display text-[15px] font-bold">
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-primary">
                        <sec.icon className="h-4 w-4" />
                      </span>
                      {sec.title}
                    </h3>
                    <p className="mt-3 whitespace-pre-line text-[12px] leading-relaxed text-muted-foreground">
                      {sec.body}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-2xl border border-border bg-card shadow-[var(--shadow-soft)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-foreground">
                    Prochaines sessions disponibles
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    Centre de Formation Professionnelle de Bizerte
                  </p>
                </div>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary">
                  {sessions.length} session{sessions.length !== 1 ? "s" : ""}
                </span>
              </div>

              <div className="space-y-3 p-4">
                {sessions.length === 0 && (
                  <div className="rounded-xl border border-dashed border-border bg-background p-10 text-center text-sm text-muted-foreground">
                    Aucune session programmée pour l'instant.
                  </div>
                )}
                {sessions.map((s) => {
                  const formateur = s.formateurs?.[0];
                  const enrolled = s.participants?.some((p: { id: string }) => p.id === user?.id);
                  const count = s.participants?.length || 0;
                  const maxCap = s.capaciteMax || formation.capaciteMax;
                  const full = maxCap ? count >= maxCap : false;
                  const pct = maxCap ? Math.min(100, Math.round((count / maxCap) * 100)) : 0;
                  const d = new Date(s.dateDebut);
                  const now = new Date();
                  const upcoming = d >= now;
                  return (
                    <div
                      key={s.id}
                      className={`rounded-xl border p-4 transition-colors ${
                        enrolled
                          ? "border-primary/25 bg-primary/[0.04]"
                          : "border-border bg-background hover:border-primary/25"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                            SESSION #{s.id.slice(0, 6).toUpperCase()}
                          </span>
                          {s.isCancelled ? (
                            <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-destructive">
                              Annulée
                            </span>
                          ) : !upcoming ? (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              Terminée
                            </span>
                          ) : full ? (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                              Complet
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                              Inscriptions ouvertes
                            </span>
                          )}
                        </div>
                        <span className="font-display text-sm font-bold text-foreground">
                          {fmtDate(s.dateDebut)} — {fmtDate(s.dateFin)}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-primary" />
                          {s.lieu || "Distanciel"}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-primary" />
                          {formateur
                            ? `${formateur.prenom} ${formateur.nom}`
                            : "Formateur à définir"}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-primary" />
                          {count}
                          {maxCap ? `/${maxCap}` : ""} inscrit{count !== 1 ? "s" : ""}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-4">
                        {maxCap ? (
                          <div className="flex min-w-[160px] flex-1 items-center gap-2">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                              <div
                                className={`h-full rounded-full ${
                                  full ? "bg-destructive" : "bg-emerald-500"
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="w-9 text-right text-[10px] font-semibold text-muted-foreground">
                              {pct}%
                            </span>
                          </div>
                        ) : (
                          <div className="flex-1" />
                        )}

                        <div className="shrink-0">
                          {enrolled ? (
                            <div className="flex items-center gap-2">
                              <Badge className="rounded-full border-primary/20 bg-primary/10 text-primary">
                                <CheckCircle2 className="mr-1 h-3 w-3" /> Inscrit
                              </Badge>
                              <Button
                                variant="outline"
                                size="sm"
                                className="gap-1.5 rounded-lg"
                                asChild
                              >
                                <Link to="/evaluation/$sessionId" params={{ sessionId: s.id }}>
                                  <Star className="h-3.5 w-3.5" /> Évaluer
                                </Link>
                              </Button>
                            </div>
                          ) : full ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled
                              className="rounded-lg bg-transparent"
                            >
                              Liste d'attente
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="brand"
                              className="gap-1.5 rounded-lg px-4"
                              disabled={enrollMutation.isPending}
                              onClick={() => handleEnroll(s.id, formation.tarif || 0)}
                            >
                              {enrollMutation.isPending ? "..." : "S'inscrire"}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {user?.role === "participant" &&
              sessions.some((s) =>
                s.participants?.some((p: { id: string }) => p.id === user?.id),
              ) && <FormationAiAssistant formationId={id} formationTitre={formation.titre} />}
          </div>

          {/* Rail d'inscription */}
          <aside className="lg:col-span-4">
            <div className="space-y-4 lg:sticky lg:top-20">
              <div className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
                <h2 className="font-display text-base font-bold text-foreground">
                  Fiche formation
                </h2>
                <div className="mt-3 space-y-2">
                  <div className="flex items-start justify-between rounded-lg bg-secondary px-3 py-2.5">
                    <span className="inline-flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
                      <Users className="h-3.5 w-3.5 text-primary" /> Public cible
                    </span>
                    <span className="text-right text-[11px] font-semibold text-foreground">
                      {typeLabel}
                    </span>
                  </div>
                  <div className="flex items-start justify-between rounded-lg bg-secondary px-3 py-2.5">
                    <span className="inline-flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
                      <Clock className="h-3.5 w-3.5 text-primary" /> Volume horaire
                    </span>
                    <span className="text-right text-[11px] font-semibold text-foreground">
                      {formation.dureeEnJours ?? "—"} jour
                      {(formation.dureeEnJours ?? 0) > 1 ? "s" : ""}
                      {formation.dureeEnHeures ? ` (${formation.dureeEnHeures} h)` : ""}
                    </span>
                  </div>
                  <div className="flex items-start justify-between rounded-lg bg-secondary px-3 py-2.5">
                    <span className="inline-flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
                      <Wallet className="h-3.5 w-3.5 text-primary" /> Tarif conventionné
                    </span>
                    <span className="text-right text-[11px] font-bold text-primary">
                      {formation.tarif ? `${formation.tarif} DT` : "Sur devis"}
                    </span>
                  </div>
                  <div className="flex items-start justify-between rounded-lg bg-secondary px-3 py-2.5">
                    <span className="inline-flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
                      <Users className="h-3.5 w-3.5 text-primary" /> Capacité max.
                    </span>
                    <span className="text-right text-[11px] font-semibold text-foreground">
                      {formation.capaciteMax ? `${formation.capaciteMax} stagiaires` : "—"}
                    </span>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-primary/15 bg-primary/[0.04] p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                    <ShieldCheck className="h-4 w-4" /> Paiement en espèces à la caisse
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    Après validation de la demande, réglez les frais au guichet du CFP Bizerte muni
                    de votre matricule STEG.
                  </p>
                </div>

                <div className="mt-4 space-y-2 border-t border-border pt-4 text-[11px]">
                  <p className="font-semibold text-foreground">Contact responsable pédagogique</p>
                  <a
                    href="tel:+21672431000"
                    className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-muted-foreground transition-colors hover:text-primary"
                  >
                    <Phone className="h-3.5 w-3.5 text-primary" /> +216 72 431 000 (Poste 450)
                  </a>
                  <a
                    href="mailto:cfp.bizerte@steg.com.tn"
                    className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-muted-foreground transition-colors hover:text-primary"
                  >
                    <Mail className="h-3.5 w-3.5 text-primary" /> cfp.bizerte@steg.com.tn
                  </a>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <div className="h-10" />

      <Dialog open={paymentDialog !== null} onOpenChange={() => setPaymentDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-2xl">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary">
                <Wallet className="h-5 w-5" />
              </span>
              Paiement requis
            </DialogTitle>
            <DialogDescription className="space-y-3 pt-3">
              <p>
                Votre inscription a été prise en compte. Pour finaliser votre inscription, vous
                devez effectuer le paiement en <strong>espèces</strong>.
              </p>
              <div className="overflow-hidden rounded-xl border border-primary/20">
                <div className="bg-primary px-4 py-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary-foreground">
                    <Hourglass className="h-3.5 w-3.5" /> Récapitulatif
                  </span>
                </div>
                <div className="space-y-2 bg-card p-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Montant à payer</span>
                    <span className="text-lg font-bold text-primary">
                      {paymentDialog?.montant || 0} DT
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Mode de paiement</span>
                    <span className="font-medium">Espèces</span>
                  </div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Une fois le paiement effectué, l'administration validera votre inscription. Vous
                recevrez une notification de confirmation.
              </p>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPaymentDialog(null)}>
              Annuler
            </Button>
            <Button
              className="shadow-[var(--shadow-soft)] transition-all hover:shadow-[var(--shadow-glow)]"
              onClick={confirmEnroll}
              disabled={enrollMutation.isPending}
            >
              {enrollMutation.isPending ? "..." : "Confirmer l'inscription"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}
