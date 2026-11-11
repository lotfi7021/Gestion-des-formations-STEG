import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { GraduationCap, Mail, Sparkles } from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { StarRating } from "@/components/star-rating";
import { getFormateurs, type Formateur } from "@/lib/api/formateurs";
import { queryKeys } from "@/lib/api/query-keys";
import { requireAuth } from "@/lib/route-auth";

export const Route = createFileRoute("/formateurs")({
  beforeLoad: () => {
    requireAuth();
  },
  head: () => ({
    meta: [
      { title: "Nos formateurs — steg_form" },
      { name: "description", content: "Découvrez les experts qui animent nos formations." },
    ],
  }),
  component: TrainersPage,
});

function TrainersPage() {
  const { data: formateurs, isLoading } = useQuery({
    queryKey: queryKeys.formateurs,
    queryFn: () => getFormateurs(),
  });

  return (
    <PageShell>
      <section className="relative overflow-hidden border-b border-border bg-secondary/50">
        <div className="paper-grain absolute inset-0 opacity-60" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-6 py-16">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
            <Sparkles className="h-3 w-3" /> Formateurs
          </span>
          <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-foreground md:text-5xl">
            Des experts <span className="text-primary">passionnés</span>.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">
            Nos formateurs combinent expérience terrain et pédagogie active. Chaque session est
            évaluée par les participants.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16">
        {isLoading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-44 rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {formateurs?.length === 0 && (
              <div className="col-span-full rounded-2xl border border-dashed border-border bg-card py-12 text-center text-sm text-muted-foreground">
                Aucun formateur pour le moment
              </div>
            )}
            {formateurs?.map((t: Formateur) => (
              <article
                key={t.id}
                className="group rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[var(--shadow-lift)]"
              >
                <div className="flex items-center gap-4">
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary font-display text-lg font-bold text-white shadow-[var(--shadow-soft)]">
                    {t.prenom?.[0]}
                    {t.nom?.[0]}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-foreground transition-colors group-hover:text-primary">
                      {t.prenom} {t.nom}
                    </h3>
                    <p className="truncate text-xs text-muted-foreground">
                      {t.specialites || "Formateur"}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2 rounded-xl bg-secondary/70 px-3 py-2">
                  <StarRating value={t.noteGlobale} />
                  <span className="text-xs font-semibold text-muted-foreground">
                    {t.noteGlobale ?? "—"}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5 text-primary" />
                    {t.sessionsAsFormateur?.length || 0} sessions
                  </span>
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-primary" />
                    <span className="truncate">{t.email}</span>
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </PageShell>
  );
}
