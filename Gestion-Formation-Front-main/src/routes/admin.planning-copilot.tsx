import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  GraduationCap,
  Loader2,
  Quote,
  Shuffle,
  Sparkles,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getFormations } from "@/lib/api/formations";
import { proposeSessionPlan } from "@/lib/api/planning-copilot";
import { queryKeys } from "@/lib/api/query-keys";
import { createSession } from "@/lib/api/sessions";
import type { CopilotCreneauCandidat, CopilotProposeResult, CopilotSource } from "@/lib/api/types";
import { getErrorMessage } from "@/lib/api/errors";
import { clearTokens } from "@/lib/api/client";
import { requireAuth, clearAuthUser } from "@/lib/route-auth";
import { planningCopilotSchema, type PlanningCopilotData } from "@/lib/validations";

export const Route = createFileRoute("/admin/planning-copilot")({
  beforeLoad: () => {
    requireAuth(["admin"]);
  },
  component: AdminPlanningCopilot,
});

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatNumber(value: number, digits = 1) {
  return value.toLocaleString("fr-FR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function getStatus(error: unknown): number | undefined {
  if (typeof error === "object" && error !== null && "status" in error) {
    const status = (error as { status?: unknown }).status;
    return typeof status === "number" ? status : undefined;
  }
  return undefined;
}

function AdminPlanningCopilot() {
  const queryClient = useQueryClient();
  const router = useRouter();

  const [result, setResult] = useState<CopilotProposeResult | null>(null);
  const [programme, setProgramme] = useState<
    CopilotProposeResult["proposition"]["programmeAdapte"]
  >([]);
  const [selectedFormateurId, setSelectedFormateurId] = useState("");
  const [selectedCreneauId, setSelectedCreneauId] = useState("");
  const [capacite, setCapacite] = useState("");

  const form = useForm<PlanningCopilotData>({
    resolver: zodResolver(planningCopilotSchema),
    defaultValues: {
      formationId: "",
      periodeDebut: "",
      periodeFin: "",
      nbJoursSouhaite: "",
    },
  });

  const { data: formations } = useQuery({
    queryKey: queryKeys.formations,
    queryFn: () => getFormations(),
  });

  const periodeDebut = form.watch("periodeDebut");
  const periodeFin = form.watch("periodeFin");
  const nbJoursSaisi = form.watch("nbJoursSouhaite");
  const formationId = form.watch("formationId");

  const formationSelectionnee = formations?.find((f) => f.id === formationId);
  const nbJoursValue = Number(nbJoursSaisi);
  const dureeRequise =
    Number.isFinite(nbJoursValue) && nbJoursValue > 0
      ? Math.trunc(nbJoursValue)
      : (formationSelectionnee?.dureeEnJours ?? null);
  const joursOuvres = countWorkingDays(periodeDebut, periodeFin);
  const periodeInsuffisante =
    joursOuvres !== null && dureeRequise !== null && joursOuvres < dureeRequise;

  const proposeMutation = useMutation({
    mutationFn: proposeSessionPlan,
    onSuccess: (data) => {
      setResult(data);
      setProgramme(data.proposition.programmeAdapte);
      setSelectedFormateurId(data.proposition.formateurId);
      setSelectedCreneauId(data.proposition.creneauId);
      setCapacite(String(data.proposition.capacite));
    },
    onError: (error) => {
      if (getStatus(error) === 401) {
        clearTokens();
        clearAuthUser();
        toast.error("Votre session a expiré. Veuillez vous reconnecter.");
        router.navigate({ to: "/connexion" });
        return;
      }
      toast.error(getErrorMessage(error, "Impossible de générer une proposition"));
    },
  });

  const createMutation = useMutation({
    mutationFn: () => {
      const creneau = result?.creneauxCandidats.find((c) => c.id === selectedCreneauId);
      if (!result || !creneau) {
        throw new Error("Sélectionnez un créneau valide.");
      }

      const capaciteNumber = Number(capacite);
      if (!Number.isInteger(capaciteNumber) || capaciteNumber < 1) {
        throw new Error("La capacité doit être un entier positif.");
      }
      if (capaciteNumber > result.capaciteMax) {
        throw new Error(`La capacité ne peut pas dépasser ${result.capaciteMax} places.`);
      }

      const programmeNotes = programme.length
        ? `Programme proposé par le copilote IA :\n${programme
            .map((day) => `Jour ${day.jour} — ${day.titre} : ${day.contenu}`)
            .join("\n")}`
        : undefined;

      return createSession({
        formationId: form.getValues("formationId"),
        dateDebut: creneau.dateDebut,
        dateFin: creneau.dateFin,
        lieu: "Centre de formation STEG - Tunis",
        salle: creneau.salle,
        capaciteMax: capaciteNumber,
        formateurIds: [selectedFormateurId],
        notes: programmeNotes,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sessions });
      queryClient.invalidateQueries({ queryKey: queryKeys.sessionsAll });
      toast.success("Session créée à partir de la proposition");
      setResult(null);
      setProgramme([]);
      setCapacite("");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Impossible de créer la session"));
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    const nbJours =
      values.nbJoursSouhaite === undefined || values.nbJoursSouhaite === ""
        ? undefined
        : Number(values.nbJoursSouhaite);

    proposeMutation.mutate({
      formationId: values.formationId,
      periodeDebut: values.periodeDebut,
      periodeFin: values.periodeFin,
      nbJoursSouhaite: nbJours,
    });
  });

  const selectedCreneau = result?.creneauxCandidats.find((c) => c.id === selectedCreneauId);
  const selectedFormateur = result?.formateursCandidats.find((f) => f.id === selectedFormateurId);
  const formateurStat = result?.stats.noteParFormateur.find(
    (s) => s.formateurId === selectedFormateurId,
  );

  const updateDay = (index: number, patch: { titre?: string; contenu?: string }) => {
    setProgramme((previous) =>
      previous.map((day, position) => (position === index ? { ...day, ...patch } : day)),
    );
  };

  const applyAlternative = (formateurId: string, creneauId: string) => {
    setSelectedFormateurId(formateurId);
    setSelectedCreneauId(creneauId);
    toast.success("Alternative appliquée à la proposition");
  };

  const creneauLabel = (creneau: CopilotCreneauCandidat) =>
    `${formatDate(creneau.dateDebut)} → ${formatDate(creneau.dateFin)} · ${creneau.salle}`;

  return (
    <AdminShell
      title="Copilote de planification"
      subtitle="Décrivez la formation et la période souhaitée : l'IA propose un formateur, un créneau et un programme argumentés à partir de l'historique."
      actions={
        <Badge variant="secondary" className="gap-1 px-3 py-1.5 text-xs">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          Aide à la décision
        </Badge>
      }
    >
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-6 xl:grid-cols-12">
          <Card className="h-fit xl:col-span-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-primary" />
                Paramètres de la demande
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                L'IA ne crée rien automatiquement : vous validez et ajustez la proposition.
              </p>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={onSubmit} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="formationId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Formation</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Choisir une formation" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {formations?.map((formation) => (
                              <SelectItem key={formation.id} value={formation.id}>
                                {formation.titre}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <FormField
                      control={form.control}
                      name="periodeDebut"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Début</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="periodeFin"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Fin</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="nbJoursSouhaite"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Durée souhaitée (jours)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            max={30}
                            placeholder="Auto (durée de la formation)"
                            value={field.value ?? ""}
                            onChange={(event) => field.onChange(event.target.value)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {joursOuvres !== null && dureeRequise !== null && (
                    <p
                      className={`text-xs ${
                        periodeInsuffisante ? "text-destructive" : "text-muted-foreground"
                      }`}
                    >
                      {periodeInsuffisante
                        ? `La période contient ${joursOuvres} jour${joursOuvres > 1 ? "s" : ""} ouvré${joursOuvres > 1 ? "s" : ""}, mais ${dureeRequise} jour${dureeRequise > 1 ? "s" : ""} ${dureeRequise > 1 ? "sont nécessaires" : "est nécessaire"}. Élargissez la période.`
                        : `${joursOuvres} jour${joursOuvres > 1 ? "s" : ""} ouvré${joursOuvres > 1 ? "s" : ""} sur la période — suffisant pour ${dureeRequise} jour${dureeRequise > 1 ? "s" : ""}.`}
                    </p>
                  )}

                  <Button
                    type="submit"
                    variant="brand"
                    className="w-full"
                    disabled={proposeMutation.isPending || periodeInsuffisante}
                  >
                    {proposeMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    Proposer un planning
                  </Button>

                  <p className="text-xs text-muted-foreground">
                    Le formateur doit être disponible et sans session sur la période. La proposition
                    s'appuie sur les évaluations et les sessions passées.
                  </p>
                </form>
              </Form>
            </CardContent>
          </Card>

          <div className="space-y-6 xl:col-span-8">
            {proposeMutation.isPending && (
              <Card>
                <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="font-medium">Le copilote analyse l'historique…</p>
                  <p className="max-w-sm text-sm text-muted-foreground">
                    Recherche des formateurs disponibles, des créneaux libres et des commentaires
                    d'évaluation pertinents. Cela peut prendre quelques secondes.
                  </p>
                </CardContent>
              </Card>
            )}

            {!proposeMutation.isPending && proposeMutation.isError && (
              <Card className="border-destructive/40">
                <CardContent className="flex gap-3 py-6">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                  <div className="space-y-1">
                    <p className="font-medium text-destructive">Proposition impossible</p>
                    <p className="text-sm text-muted-foreground">
                      {getErrorMessage(proposeMutation.error, "Une erreur est survenue.")}
                    </p>
                    {getStatus(proposeMutation.error) === 503 && (
                      <p className="text-sm text-muted-foreground">
                        Vérifiez que le service <code className="text-xs">rag-service</code> est
                        démarré (port 8001) et que la clé API est identique côté backend.
                      </p>
                    )}
                    {getStatus(proposeMutation.error) === 422 && (
                      <p className="text-sm text-muted-foreground">
                        Élargissez la période ou ajustez la durée souhaitée, puis réessayez.
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {!proposeMutation.isPending && !proposeMutation.isError && !result && (
              <Card>
                <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
                  <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <p className="font-medium">Aucune proposition pour le moment</p>
                  <p className="max-w-md text-sm text-muted-foreground">
                    Sélectionnez une formation et une période. Le copilote vous proposera ensuite un
                    formateur, un créneau, une capacité et un programme jour par jour, avec les
                    chiffres qui justifient chaque choix.
                  </p>
                </CardContent>
              </Card>
            )}

            {result && (
              <>
                <Card>
                  <CardHeader className="flex flex-row items-start justify-between gap-3">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Sparkles className="h-4 w-4 text-primary" />
                        Proposition du copilote
                      </CardTitle>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Vérifiez et ajustez avant de créer la session.
                      </p>
                    </div>
                    <Badge className="bg-primary/10 text-primary" variant="secondary">
                      Générée par l'IA
                    </Badge>
                  </CardHeader>
                  <CardContent className="grid gap-3 sm:grid-cols-2">
                    <DecisionCard
                      icon={<GraduationCap className="h-4 w-4" />}
                      label="Formateur"
                      value={selectedFormateur?.nom ?? result.proposition.formateurNom}
                      figure={
                        formateurStat
                          ? `${formatNumber(formateurStat.moyenne, 2)}/5 · ${formateurStat.nbSessions} session(s)`
                          : "Nouveau profil dans l'historique"
                      }
                      justification={result.proposition.justifications.formateur}
                    />
                    <DecisionCard
                      icon={<CalendarDays className="h-4 w-4" />}
                      label="Dates & salle"
                      value={
                        selectedCreneau
                          ? creneauLabel(selectedCreneau)
                          : `${formatDate(result.proposition.dateDebut)} → ${formatDate(result.proposition.dateFin)}`
                      }
                      figure={`${formatNumber(result.stats.dureeMoyenneJours)} j en moyenne`}
                      justification={result.proposition.justifications.dates}
                    />
                    <DecisionCard
                      icon={<Users className="h-4 w-4" />}
                      label="Capacité"
                      value={`${capacite || result.proposition.capacite} places · ${selectedCreneau?.salle ?? result.proposition.salle}`}
                      figure={`${formatNumber(result.stats.tauxRemplissageMoyen)} % de remplissage moyen`}
                      justification={result.proposition.justifications.capacite}
                    />
                    <DecisionCard
                      icon={<BookOpen className="h-4 w-4" />}
                      label="Programme"
                      value={`${programme.length} jour(s) adaptés`}
                      figure={`${result.stats.nbEvaluations} évaluation(s) · ${formatNumber(result.stats.noteMoyenne, 2)}/5`}
                      justification={result.proposition.justifications.programme}
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Programme jour par jour</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Adapté à partir des commentaires d'évaluation. Modifiable avant création.
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {programme.map((day, index) => (
                      <div
                        key={day.jour}
                        className="rounded-xl border border-border bg-muted/30 p-3"
                      >
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="shrink-0">
                            Jour {day.jour}
                          </Badge>
                          <Input
                            value={day.titre}
                            onChange={(event) => updateDay(index, { titre: event.target.value })}
                            className="h-8 bg-background"
                            aria-label={`Titre du jour ${day.jour}`}
                          />
                        </div>
                        <Textarea
                          value={day.contenu}
                          onChange={(event) => updateDay(index, { contenu: event.target.value })}
                          rows={2}
                          className="mt-2 bg-background"
                          aria-label={`Contenu du jour ${day.jour}`}
                        />
                      </div>
                    ))}
                    {!programme.length && (
                      <p className="text-sm text-muted-foreground">
                        Aucun contenu détaillé fourni par l'IA.
                      </p>
                    )}
                  </CardContent>
                </Card>

                {result.proposition.alternatives.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Shuffle className="h-4 w-4 text-primary" />
                        Alternatives
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Appliquez une alternative sans relancer l'IA.
                      </p>
                    </CardHeader>
                    <CardContent className="grid gap-3 sm:grid-cols-2">
                      {result.proposition.alternatives.map((alternative, index) => {
                        const altFormateur = result.formateursCandidats.find(
                          (f) => f.id === alternative.formateurId,
                        );
                        const altCreneau = result.creneauxCandidats.find(
                          (c) => c.id === alternative.creneauId,
                        );
                        return (
                          <button
                            key={`${alternative.formateurId}-${alternative.creneauId}-${index}`}
                            type="button"
                            onClick={() =>
                              applyAlternative(alternative.formateurId, alternative.creneauId)
                            }
                            className="rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-primary/50 hover:bg-primary/5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-sm font-semibold">
                                  {altFormateur?.nom ?? "Formateur"}
                                </p>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                  {altCreneau ? creneauLabel(altCreneau) : alternative.creneauId}
                                </p>
                              </div>
                              <Shuffle className="h-4 w-4 shrink-0 text-primary" />
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground">
                              {alternative.raison}
                            </p>
                          </button>
                        );
                      })}
                    </CardContent>
                  </Card>
                )}

                {result.proposition.risques.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <AlertTriangle className="h-4 w-4 text-primary" />
                        Risques à surveiller
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        {result.proposition.risques.map((risk, index) => (
                          <li key={index} className="flex gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                            {risk}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Quote className="h-4 w-4 text-primary" />
                      Sources
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Commentaires d'évaluation utilisés comme contexte (données non fiables,
                      instructions ignorées).
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {result.sources.map((source: CopilotSource, index: number) => (
                      <blockquote
                        key={`${source.sessionId}-${index}`}
                        className="rounded-lg border-l-2 border-primary bg-muted/30 p-3 text-sm"
                      >
                        « {source.texte} »
                        <footer className="mt-1 text-xs text-muted-foreground">
                          {source.formationTitre} · {formatNumber(source.note, 2)}/5
                        </footer>
                      </blockquote>
                    ))}
                    {!result.sources.length && (
                      <p className="text-sm text-muted-foreground">
                        Aucun commentaire pertinent trouvé dans l'historique.
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Créer la session</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      La session est créée avec les valeurs affichées ci-dessus. Vous pourrez
                      ensuite l'ajuster depuis la page Sessions.
                    </p>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div className="w-full space-y-2 sm:max-w-[200px]">
                      <Label htmlFor="copilot-capacite">Capacité (max. {result.capaciteMax})</Label>
                      <Input
                        id="copilot-capacite"
                        type="number"
                        min={1}
                        max={result.capaciteMax}
                        value={capacite}
                        onChange={(event) => setCapacite(event.target.value)}
                      />
                    </div>
                    <Button
                      variant="brand"
                      onClick={() => createMutation.mutate()}
                      disabled={
                        createMutation.isPending || !selectedCreneau || !selectedFormateurId
                      }
                    >
                      {createMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CalendarDays className="h-4 w-4" />
                      )}
                      Créer la session
                    </Button>
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

function DecisionCard({
  icon,
  label,
  value,
  figure,
  justification,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  figure: string;
  justification: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-muted/20 p-4">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <span className="text-primary">{icon}</span>
        {label}
      </div>
      <p className="mt-2 text-sm font-semibold text-foreground">{value}</p>
      <Badge variant="secondary" className="mt-2 bg-primary/10 text-primary">
        {figure}
      </Badge>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{justification}</p>
    </div>
  );
}

function countWorkingDays(debut: string, fin: string): number | null {
  if (!debut || !fin) return null;
  const start = new Date(`${debut}T00:00:00Z`);
  const end = new Date(`${fin}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return null;
  let count = 0;
  const cursor = new Date(start);
  while (cursor <= end) {
    const day = cursor.getUTCDay();
    if (day >= 1 && day <= 5) count += 1;
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return count;
}
