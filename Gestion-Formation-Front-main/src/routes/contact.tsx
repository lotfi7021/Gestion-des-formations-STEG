import { createFileRoute } from "@tanstack/react-router";
import { Mail, MapPin, Phone, Send } from "lucide-react";
import type { InputHTMLAttributes } from "react";
import { PageShell } from "@/components/page-shell";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — steg_form" },
      { name: "description", content: "Discutons de votre projet formation." },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <PageShell>
      <section className="mx-auto grid max-w-7xl gap-10 px-6 py-16 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
            <Mail className="h-3 w-3" /> Contact
          </span>
          <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-foreground md:text-4xl">
            Parlons de votre projet.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
            Réponse sous 24h ouvrées. Nos équipes vous proposent une démo personnalisée selon vos
            besoins.
          </p>

          <div className="mt-8 space-y-3">
            {[
              { icon: Mail, label: "Email", value: "contact-formation@steg.tn" },
              { icon: Phone, label: "Téléphone", value: "+216 72 000 000" },
              { icon: MapPin, label: "Adresse", value: "Direction de la Formation, Bizerte" },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center gap-3.5 rounded-xl border border-border bg-card p-4 shadow-[var(--shadow-soft)]"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent text-primary">
                  <item.icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {item.label}
                  </p>
                  <p className="text-sm font-medium text-foreground">{item.value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7">
          <form className="rounded-2xl border border-border bg-card p-7 shadow-[var(--shadow-lift)] md:p-8">
            <h2 className="font-display text-lg font-bold">Envoyez-nous un message</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Renseignez vos coordonnées et décrivez votre besoin.
            </p>
            <div className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Prénom" placeholder="Marie" />
                <Field label="Nom" placeholder="Durand" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="E-mail pro" placeholder="marie@entreprise.fr" type="email" />
                <Field label="Entreprise" placeholder="Acme SA" />
              </div>
              <div>
                <label className="text-xs font-semibold text-foreground">Votre message</label>
                <textarea
                  rows={5}
                  placeholder="Décrivez votre besoin en formation…"
                  className="mt-1.5 w-full resize-none rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-sky focus:ring-[3px] focus:ring-sky/25"
                />
              </div>
            </div>
            <button
              type="button"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-lift)] transition-all hover:brightness-105"
            >
              <Send className="h-4 w-4" /> Envoyer ma demande
            </button>
          </form>
        </div>
      </section>
    </PageShell>
  );
}

function Field({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="text-xs font-semibold text-foreground">{label}</label>
      <input
        {...props}
        className="mt-1.5 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-sky focus:ring-[3px] focus:ring-sky/25"
      />
    </div>
  );
}
