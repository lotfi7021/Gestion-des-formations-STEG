import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AdminShell } from "@/components/admin-shell";
import { getEvaluations, type Evaluation } from "@/lib/api/evaluations";
import { getFormations } from "@/lib/api/formations";
import { getFormateurs } from "@/lib/api/formateurs";
import { queryKeys } from "@/lib/api/query-keys";
import {
  Star,
  Loader2,
  MessageSquareText,
  Filter,
  X,
  BookOpen,
  Monitor,
  UserCheck,
  ThumbsUp,
  Building,
  Percent,
  Eye,
  type LucideIcon,
} from "lucide-react";
import { useState, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { StarRating } from "@/components/star-rating";

export const Route = createFileRoute("/admin/evaluations")({
  head: () => ({ meta: [{ title: "Évaluations — steg_form Admin" }] }),
  component: AdminEvaluationsPage,
});

const sectionLabels: Record<string, { label: string; icon: LucideIcon }> = {
  noteObjectifClarte: { label: "Clarté des objectifs", icon: BookOpen },
  noteContenu: { label: "Contenu", icon: BookOpen },
  noteUtilite: { label: "Utilité pour le travail", icon: BookOpen },
  noteDureeRythme: { label: "Durée et rythme", icon: BookOpen },
  noteConfortSalle: { label: "Confort de la salle", icon: Monitor },
  noteEquipements: { label: "Équipements", icon: Monitor },
  noteSupports: { label: "Supports remis", icon: Monitor },
  noteMaitriseSujet: { label: "Maîtrise du sujet", icon: UserCheck },
  noteClarteExplications: { label: "Clarté des explications", icon: UserCheck },
  noteAnimation: { label: "Animation", icon: UserCheck },
  noteCapaciteReponse: { label: "Capacité à répondre", icon: UserCheck },
  noteSatisfactionGlobale: { label: "Satisfaction globale", icon: ThumbsUp },
};

const sectionGroups = [
  {
    key: "avis",
    title: "Avis sur la formation",
    icon: BookOpen,
    fields: ["noteObjectifClarte", "noteContenu", "noteUtilite", "noteDureeRythme"],
  },
  {
    key: "conditions",
    title: "Conditions matérielles",
    icon: Monitor,
    fields: ["noteConfortSalle", "noteEquipements", "noteSupports"],
  },
  {
    key: "formateur",
    title: "Évaluation du formateur",
    icon: UserCheck,
    fields: ["noteMaitriseSujet", "noteClarteExplications", "noteAnimation", "noteCapaciteReponse"],
  },
  {
    key: "global",
    title: "Appréciation globale",
    icon: ThumbsUp,
    fields: ["noteSatisfactionGlobale"],
  },
];

function pct(val: number, total: number) {
  return total ? `${Math.round((val / total) * 100)}%` : "—";
}

function AdminEvaluationsPage() {
  const [formationFilter, setFormationFilter] = useState("");
  const [formateurFilter, setFormateurFilter] = useState("");
  const [selectedEval, setSelectedEval] = useState<Evaluation | null>(null);
  const { data: formations } = useQuery({
    queryKey: queryKeys.formations,
    queryFn: () => getFormations(),
  });
  const { data: formateurs } = useQuery({
    queryKey: queryKeys.formateurs,
    queryFn: () => getFormateurs(),
  });

  const { data: evaluations, isLoading } = useQuery({
    queryKey: queryKeys.evaluations({
      formationId: formationFilter,
      formateurId: formateurFilter,
    }),
    queryFn: () =>
      getEvaluations({
        formationId: formationFilter || undefined,
        formateurId: formateurFilter || undefined,
      }),
  });

  const avg = (vals: (number | string | undefined | null)[]) => {
    const nums = vals
      .filter((v) => v != null)
      .map((v) => Number(v))
      .filter((v) => Number.isFinite(v));
    return nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1) : "—";
  };

  const avgSection = (fields: string[]) => {
    if (!evaluations) return "—";
    const vals = evaluations.flatMap((e) =>
      fields.map((f) => (e as unknown as Record<string, number | undefined>)[f]),
    );
    return avg(vals);
  };

  const stats = useMemo(() => {
    if (!evaluations) return null;
    const total = evaluations.length;
    const n4 = evaluations.filter((e) => e.note >= 4).length;
    const recommends = evaluations.filter((e) => e.recommande).length;
    const hasAvis = evaluations.some((e) => e.noteObjectifClarte != null);
    return {
      total,
      successRate: pct(n4, total),
      recommendRate: pct(recommends, total),
      avgNote: avg(evaluations.map((e) => e.note)),
      avgAvis: hasAvis
        ? avgSection(["noteObjectifClarte", "noteContenu", "noteUtilite", "noteDureeRythme"])
        : "—",
      avgConditions: hasAvis
        ? avgSection(["noteConfortSalle", "noteEquipements", "noteSupports"])
        : "—",
      avgFormateur: hasAvis
        ? avgSection([
            "noteMaitriseSujet",
            "noteClarteExplications",
            "noteAnimation",
            "noteCapaciteReponse",
          ])
        : "—",
      avgCfpStir: avg(evaluations.map((e) => e.noteCfpStir)),
    };
  }, [evaluations]);

  const formationOpts = useMemo(() => {
    if (!formations || !evaluations) return [];
    const ids = new Set(evaluations.map((e) => e.session?.formation?.id).filter(Boolean));
    return formations.filter((f) => ids.has(f.id));
  }, [formations, evaluations]);

  const formateurOpts = useMemo(() => {
    if (!formateurs || !evaluations) return [];
    const ids = new Set(evaluations.map((e) => e.formateur?.id).filter(Boolean));
    return formateurs.filter((f) => ids.has(f.id));
  }, [formateurs, evaluations]);

  const dimensionRows = stats
    ? [
        {
          key: "avis",
          label: "Avis sur la formation",
          icon: BookOpen,
          value: stats.avgAvis,
          max: 4,
          tint: "bg-primary",
        },
        {
          key: "conditions",
          label: "Conditions matérielles",
          icon: Monitor,
          value: stats.avgConditions,
          max: 4,
          tint: "bg-sky",
        },
        {
          key: "formateur",
          label: "Évaluation du formateur",
          icon: UserCheck,
          value: stats.avgFormateur,
          max: 4,
          tint: "bg-emerald-500",
        },
        {
          key: "cfp",
          label: "Appréciation CFP STIR",
          icon: Building,
          value: stats.avgCfpStir,
          max: 5,
          tint: "bg-amber-500",
        },
      ].filter((row) => row.value !== "—")
    : [];

  return (
    <AdminShell
      title="Suivi des évaluations & satisfaction"
      subtitle="Retours à chaud des participants du CFP Bizerte : notes par dimension, commentaires et taux de recommandation par formation."
    >
      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Évaluations reçues",
                value: stats?.total ?? 0,
                hint: "Retours participants collectés",
                icon: MessageSquareText,
                tint: "bg-accent text-primary",
              },
              {
                label: "Taux de succès",
                value: stats?.successRate ?? "—",
                hint: "Notes ≥ 4 / 5",
                icon: ThumbsUp,
                tint: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
              },
              {
                label: "Recommandation",
                value: stats?.recommendRate ?? "—",
                hint: "Recommandent cette formation",
                icon: Percent,
                tint: "bg-sky/15 text-sky",
              },
              {
                label: "Moyenne générale",
                value: `${stats?.avgNote ?? "—"} / 5`,
                hint: "Satisfaction globale",
                icon: Star,
                tint: "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
              },
            ].map((k) => (
              <div
                key={k.label}
                className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {k.label}
                    </p>
                    <p className="mt-2 font-display text-[30px] font-extrabold leading-none tabular-nums text-foreground">
                      {k.value}
                    </p>
                  </div>
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${k.tint}`}
                  >
                    <k.icon className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-3 border-t border-border pt-2.5 text-[11px] text-muted-foreground">
                  {k.hint}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-soft)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <Filter className="h-3.5 w-3.5" /> Filtrer par
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={formationFilter}
                  onChange={(e) => setFormationFilter(e.target.value)}
                  className="h-9 rounded-xl border border-border bg-background px-3 text-xs outline-none transition-shadow focus:border-sky focus:ring-[3px] focus:ring-sky/25"
                >
                  <option value="">Toutes les formations</option>
                  {formationOpts.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.titre}
                    </option>
                  ))}
                </select>
                <select
                  value={formateurFilter}
                  onChange={(e) => setFormateurFilter(e.target.value)}
                  className="h-9 rounded-xl border border-border bg-background px-3 text-xs outline-none transition-shadow focus:border-sky focus:ring-[3px] focus:ring-sky/25"
                >
                  <option value="">Tous les formateurs</option>
                  {formateurOpts.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.prenom} {f.nom}
                    </option>
                  ))}
                </select>
                {(formationFilter || formateurFilter) && (
                  <button
                    onClick={() => {
                      setFormationFilter("");
                      setFormateurFilter("");
                    }}
                    className="flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  >
                    <X className="h-3 w-3" /> Réinitialiser
                  </button>
                )}
              </div>
            </div>

            {dimensionRows.length > 0 && (
              <div className="grid gap-x-8 gap-y-4 border-b border-border px-5 py-5 md:grid-cols-2">
                {dimensionRows.map((row) => {
                  const numeric = Number(row.value);
                  const width = Number.isFinite(numeric) ? (numeric / row.max) * 100 : 0;
                  return (
                    <div key={row.key}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-semibold text-foreground">
                          <span className="grid h-6 w-6 place-items-center rounded-md bg-secondary text-primary">
                            <row.icon className="h-3 w-3" />
                          </span>
                          {row.label}
                        </span>
                        <span className="font-display font-bold tabular-nums text-foreground">
                          {row.value}
                          <span className="text-muted-foreground"> / {row.max}</span>
                        </span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                        <div
                          className={`h-full rounded-full ${row.tint} transition-all duration-500`}
                          style={{ width: `${Math.min(100, Math.max(2, width))}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {!evaluations || evaluations.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-20 text-center text-muted-foreground">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-secondary">
                  <MessageSquareText className="h-7 w-7 text-muted-foreground" />
                </span>
                <p className="font-display text-lg font-bold text-foreground">
                  Aucune évaluation pour le moment
                </p>
                <p className="text-sm">Les évaluations des participants apparaîtront ici.</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_130px_150px_100px_80px] items-center gap-4 border-b border-border bg-secondary/60 px-5 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground max-lg:hidden">
                  <span>Participant</span>
                  <span>Formation</span>
                  <span>Formateur</span>
                  <span>Note</span>
                  <span>Date</span>
                  <span className="text-right">Détail</span>
                </div>
                <ul className="divide-y divide-border">
                  {evaluations.map((e) => (
                    <li
                      key={e.id}
                      className="grid grid-cols-1 items-center gap-2 px-5 py-3.5 text-sm transition-colors hover:bg-secondary/30 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_130px_150px_100px_80px] lg:gap-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-[10px] font-bold text-white">
                          {e.participant?.prenom?.[0]}
                          {e.participant?.nom?.[0]}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">
                            {e.participant?.prenom} {e.participant?.nom}
                          </p>
                          {e.recommande && (
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                              Recommande la formation
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-foreground">
                          {e.session?.formation?.titre || "Formation inconnue"}
                        </p>
                        {e.commentaire && (
                          <p className="truncate text-[11px] italic text-muted-foreground">
                            "{e.commentaire}"
                          </p>
                        )}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {e.formateur?.prenom} {e.formateur?.nom}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold tabular-nums text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                          <Star className="h-3 w-3 fill-current" />
                          {e.note}
                        </span>
                        <StarRating
                          value={e.note}
                          className="h-3.5 w-3.5"
                          emptyClassName="text-muted-foreground/15"
                        />
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {new Date(e.dateEvaluation).toLocaleDateString("fr-FR")}
                      </p>
                      <div className="flex justify-end">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1 rounded-lg text-xs"
                          onClick={() => setSelectedEval(e)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Voir
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <p className="mt-3 text-[11px] text-muted-foreground">
            {evaluations?.length ?? 0} évaluation{(evaluations?.length ?? 0) !== 1 ? "s" : ""}{" "}
            affichée
            {(evaluations?.length ?? 0) !== 1 ? "s" : ""}
          </p>
        </>
      )}

      <Dialog open={!!selectedEval} onOpenChange={(o) => !o && setSelectedEval(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-lg font-bold">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-primary">
                <MessageSquareText className="h-4 w-4" />
              </span>
              Détail de l'évaluation
            </DialogTitle>
          </DialogHeader>

          {selectedEval && (
            <div className="space-y-5">
              <div className="rounded-xl bg-secondary/50 p-4">
                <p className="font-semibold text-foreground">
                  {selectedEval.participant?.prenom} {selectedEval.participant?.nom}
                </p>
                <p className="text-sm text-muted-foreground">
                  {selectedEval.session?.formation?.titre}
                </p>
                <p className="text-xs text-muted-foreground">
                  Formateur : {selectedEval.formateur?.prenom} {selectedEval.formateur?.nom}
                </p>
                <p className="text-xs text-muted-foreground">
                  {new Date(selectedEval.dateEvaluation).toLocaleDateString("fr-FR")}
                </p>
              </div>

              {sectionGroups.map((group) => {
                const values = group.fields
                  .map((f) => ({
                    key: f,
                    value: (selectedEval as unknown as Record<string, number | undefined>)[f],
                  }))
                  .filter((v): v is { key: string; value: number } => v.value != null);
                if (values.length === 0) return null;
                return (
                  <div key={group.key}>
                    <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
                      <span className="grid h-7 w-7 place-items-center rounded-lg bg-accent text-primary">
                        <group.icon className="h-3.5 w-3.5" />
                      </span>
                      {group.title}
                    </p>
                    <div className="space-y-1.5">
                      {values.map((v) => (
                        <div key={v.key} className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">
                            {sectionLabels[v.key]?.label || v.key}
                          </span>
                          <div className="flex items-center gap-2">
                            <div className="flex gap-0.5">
                              {[1, 2, 3, 4].map((s) => (
                                <Star
                                  key={s}
                                  className={`h-3.5 w-3.5 ${
                                    s <= v.value
                                      ? "fill-ochre text-ochre"
                                      : "text-muted-foreground/15"
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="w-4 text-right text-xs tabular-nums text-muted-foreground">
                              {v.value}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}

              {selectedEval.noteCfpStir != null && (
                <div>
                  <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-accent text-primary">
                      <Building className="h-3.5 w-3.5" />
                    </span>
                    Appréciation CFP STIR
                  </p>
                  <StarRating
                    value={selectedEval.noteCfpStir}
                    className="h-5 w-5"
                    emptyClassName="text-muted-foreground/15"
                  />
                </div>
              )}

              {selectedEval.commentaire && (
                <div>
                  <p className="mb-1 text-sm font-semibold">Commentaire</p>
                  <p className="rounded-xl bg-muted/30 p-3 text-sm italic leading-relaxed">
                    "{selectedEval.commentaire}"
                  </p>
                </div>
              )}

              {selectedEval.pointsForts && (
                <div>
                  <p className="mb-1 text-sm font-semibold">Points forts</p>
                  <p className="rounded-xl bg-muted/30 p-3 text-sm leading-relaxed">
                    {selectedEval.pointsForts}
                  </p>
                </div>
              )}

              {selectedEval.pointsAmeliorer && (
                <div>
                  <p className="mb-1 text-sm font-semibold">Points à améliorer</p>
                  <p className="rounded-xl bg-muted/30 p-3 text-sm leading-relaxed">
                    {selectedEval.pointsAmeliorer}
                  </p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
