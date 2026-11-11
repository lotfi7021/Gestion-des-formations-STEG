import { createFileRoute } from "@tanstack/react-router";
import { Building2, ShieldCheck, Sparkles, Users } from "lucide-react";
import { PageShell } from "@/components/page-shell";

export const Route = createFileRoute("/a-propos")({
  head: () => ({
    meta: [
      { title: "À propos — steg_form" },
      {
        name: "description",
        content: "Notre mission : simplifier la gestion de la formation professionnelle.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <PageShell>
      <section className="relative overflow-hidden border-b border-border bg-secondary/50">
        <div className="paper-grain absolute inset-0 opacity-60" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-6 py-20">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
            <Sparkles className="h-3 w-3" /> À propos
          </span>
          <h1 className="mt-4 max-w-3xl font-display text-3xl font-extrabold leading-tight tracking-tight text-foreground md:text-5xl">
            La STEG forme ses agents <span className="text-primary">avec excellence</span>.
          </h1>
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">
            Un portail unique pour centraliser le cycle de formation, sécuriser les habilitations et
            valoriser les compétences des agents de la Société Tunisienne de l'Électricité et du
            Gaz.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="rounded-2xl border border-border bg-card p-7 shadow-[var(--shadow-soft)]">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent text-primary">
                <Building2 className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-display text-lg font-bold">Moderniser la formation</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                La Société Tunisienne de l'Électricité et du Gaz (STEG) a mis en place steg_form
                pour moderniser la gestion de la formation au sein de ses directions et districts.
                Ce portail centralise l'ensemble du cycle de formation : habilitations électriques,
                sécurité industrielle, normes ISO, et développement des compétences de ses agents.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-7 shadow-[var(--shadow-soft)]">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent text-primary">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-display text-lg font-bold">Conformité & qualité</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Le centre de formation de Bizerte intervient pour coordonner les sessions et
                garantir la conformité des habilitations obligatoires, avec une traçabilité complète
                des présences, évaluations et attestations.
              </p>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-primary p-7 text-primary-foreground shadow-[var(--shadow-lift)]">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/15 backdrop-blur">
                <Users className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-display text-lg font-bold text-white">Le CFP Bizerte</h2>
              <p className="mt-2 text-sm leading-relaxed text-white/80">
                Une équipe pédagogique dédiée qui accompagne les agents STEG tout au long de leur
                parcours, du catalogue jusqu'à la certification.
              </p>
              <div className="mt-6 grid grid-cols-3 gap-2 border-t border-white/20 pt-5 text-center">
                {[
                  { k: "1958", v: "Création" },
                  { k: "450+", v: "Agents/an" },
                  { k: "35", v: "Formations" },
                ].map((s) => (
                  <div key={s.v}>
                    <div className="font-display text-2xl font-extrabold text-white">{s.k}</div>
                    <div className="mt-0.5 text-[10px] uppercase tracking-wider text-white/70">
                      {s.v}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
