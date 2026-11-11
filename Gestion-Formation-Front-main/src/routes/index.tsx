import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  GraduationCap,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
  Star,
  Sun,
  Users,
  Zap,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { PageShell } from "@/components/page-shell";
import { useAuth } from "@/contexts/auth-context";
import { getFormations } from "@/lib/api/formations";
import { API_URL } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "steg_form — Gestion intelligente des formations STEG" },
      {
        name: "description",
        content:
          "Pilotez intra, inter et catalogue depuis une seule plateforme : sessions, formateurs, certificats, signatures.",
      },
      { property: "og:title", content: "steg_form — Plateforme de gestion des formations STEG" },
      {
        property: "og:description",
        content: "La plateforme française pour gérer toutes vos formations professionnelles.",
      },
    ],
  }),
  component: Index,
});

const metiers = [
  {
    icon: Zap,
    title: "Distribution Électrique & Postes HT/BT",
    desc: "Haute tension, réseaux de distribution, postes sources et manœuvres d'exploitation. Consignations, essais et procédures d'intervention.",
    modules: "14",
  },
  {
    icon: Flame,
    title: "Transport & Réseaux Gaziers",
    desc: "Conduites, postes de détente, branchements et sécurité gaz. Intervenez en réseau de distribution sous conditions de pression contrôlées.",
    modules: "8",
  },
  {
    icon: ShieldCheck,
    title: "Sécurité Industrielle & Habilitations",
    desc: "B2V, BR, BC, consignations, travaux en hauteur et espaces confinés. Parcours de prévention et habilitations réglementaires.",
    modules: "12",
  },
  {
    icon: Sun,
    title: "Énergies Renouvelables & Smart Grids",
    desc: "Photovoltaïque, réseaux intelligents, comptage et efficacité énergétique. Intégration des ENR et pilotage des flux de distribution.",
    modules: "7",
  },
  {
    icon: ClipboardCheck,
    title: "Management & Projets",
    desc: "Conduite de projets, management d'équipes et qualité QSE. Outils de pilotage et méthodes d'amélioration continue.",
    modules: "6",
  },
];

const campusPoints = [
  {
    title: "Simulateurs d'exploitation grandeur nature",
    desc: "Réseaux électriques et gaziers, postes de transformation et bancs d'essais reproduisant les conditions réelles d'intervention.",
  },
  {
    title: "Campus pédagogique central et équipé",
    desc: "Salles de cours, ateliers HT/BT, laboratoire gaz et espaces collaboratifs au cœur du District de Bizerte.",
  },
  {
    title: "Certifications alignées au TFP & CNFCPP",
    desc: "Parcours éligibles aux dispositifs de la Taxe de Formation Professionnelle et aux référentiels nationaux.",
  },
];

function Index() {
  const { isAuthenticated, user } = useAuth();
  const { data: formations, isLoading } = useQuery({
    queryKey: queryKeys.formations,
    queryFn: () => getFormations(),
  });
  const featured = formations?.slice(0, 3) || [];

  return (
    <PageShell>
      {/* Hero — composition Stitch : promesse à gauche, carte session flottante à droite */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[980px] -translate-x-1/2 rounded-full bg-primary/[0.06] blur-3xl"
          aria-hidden
        />
        <div className="relative mx-auto max-w-[1440px] px-6 pb-14 pt-10">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full bg-secondary px-3.5 py-1.5 shadow-[var(--shadow-soft)]">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-[11px] font-semibold text-primary">
                  Nouveautés de la plateforme formation 2025
                </span>
              </span>
              <h1 className="mt-5 font-display text-[34px] font-extrabold leading-[1.08] tracking-tight text-foreground md:text-[44px] lg:text-[52px]">
                Excellence technique & montée en compétences au cœur de la{" "}
                <span className="text-primary">transition énergétique STEG</span>
              </h1>
              <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
                Centre d'excellence technique de Bizerte. Formez vos équipes aux métiers haute
                tension, distribution du gaz, sécurité industrielle et réseaux intelligents avec des
                équipements industriels certifiants.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                {isAuthenticated ? (
                  <>
                    <Link
                      to="/catalogue"
                      className="group inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-lift)] transition-all duration-300 hover:-translate-y-0.5 hover:brightness-105"
                    >
                      Découvrir le catalogue
                      <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                    </Link>
                    {user?.role === "admin" ? (
                      <SecondaryLink to="/admin" label="Administration" />
                    ) : user?.role === "formateur" ? (
                      <SecondaryLink to="/formateur/dashboard" label="Mes sessions" />
                    ) : (
                      <SecondaryLink to="/mes-formations" label="Mon parcours" />
                    )}
                  </>
                ) : (
                  <>
                    <Link
                      to="/connexion"
                      className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-lift)] transition-all duration-300 hover:-translate-y-0.5 hover:brightness-105"
                    >
                      Accéder à la plateforme <Lock className="h-4 w-4" />
                    </Link>
                    <SecondaryLink to="/contact" label="Demander une démonstration" />
                  </>
                )}
              </div>

              <dl className="mt-10 grid max-w-xl grid-cols-3 gap-6 border-t border-border pt-7">
                <div>
                  <dt className="font-display text-[32px] font-extrabold leading-none tracking-tight text-primary">
                    +12 500
                  </dt>
                  <dd className="mt-1.5 text-xs text-muted-foreground">Agents STEG formés</dd>
                </div>
                <div>
                  <dt className="font-display text-[32px] font-extrabold leading-none tracking-tight text-primary">
                    96.8%
                  </dt>
                  <dd className="mt-1.5 text-xs text-muted-foreground">Satisfaction stagiaires</dd>
                </div>
                <div>
                  <dt className="font-display text-[32px] font-extrabold leading-none tracking-tight text-primary">
                    {formations?.length ?? 0}
                  </dt>
                  <dd className="mt-1.5 text-xs text-muted-foreground">Modules certifiants</dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-5">
              <div className="relative pt-8">
                <div className="absolute -left-4 top-0 z-0 w-64 rounded-xl border border-border bg-card p-3 shadow-[var(--shadow-soft)] sm:-left-6">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Sessions confirmées <span className="text-primary">2 / 5</span>
                  </p>
                  <p className="mt-1 truncate text-[12px] font-semibold">
                    Sécurité des manœuvres HTB
                  </p>
                  <p className="text-[11px] text-muted-foreground">12 – 14 février 2025</p>
                </div>
                <div className="relative z-10 ml-auto w-[92%] rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-deep)]">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                      <Calendar className="h-3 w-3" /> Session confirmée
                    </span>
                    <span className="text-[11px] text-muted-foreground">CFP Bizerte</span>
                  </div>
                  <h2 className="mt-3 font-display text-lg font-bold leading-snug text-foreground">
                    Sécurité des manœuvres HTB & équipements de protection
                  </h2>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-primary" /> 18 – 20 mars 2025
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-primary" /> Atelier B12
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-secondary p-2.5">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-bold text-white">
                      NB
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-semibold text-foreground">
                        M. Nizar Ben Salah
                      </p>
                      <p className="truncate text-[10px] text-muted-foreground">
                        Expert Haute Tension STEG
                      </p>
                    </div>
                    <BadgeCheck className="h-4 w-4 text-primary" />
                  </div>
                  <div className="mt-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-muted-foreground">Jauge d'inscriptions</span>
                      <span className="font-semibold text-primary">14 / 15 places (93%)</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                      <div className="h-full w-[93%] rounded-full bg-primary" />
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="grid h-[70px] w-[70px] shrink-0 place-items-center rounded-xl border border-border bg-white shadow-inner">
                      <QrCode className="h-9 w-9 text-foreground" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold text-foreground">
                        Émargement numérique
                      </p>
                      <p className="mt-0.5 text-[10px] leading-relaxed text-muted-foreground">
                        Pointage instantané par badge ou mobile à l'accueil du CFP.
                      </p>
                      <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-secondary px-2 py-1 text-[10px] font-semibold text-primary">
                        <Users className="h-3 w-3" /> Présences 14/15
                      </div>
                    </div>
                  </div>
                </div>
                <div className="relative z-20 -mt-4 ml-auto mr-2 flex w-[70%] items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 shadow-[var(--shadow-lift)]">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span className="text-[10px] font-semibold text-foreground">
                    Attestation certifiée CNFCPP
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Métiers */}
      <section className="border-y border-border bg-secondary/40">
        <div className="mx-auto max-w-[1440px] px-6 py-16">
          <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
                <BookOpen className="h-3.5 w-3.5" />
                Filières & expertise
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight md:text-[38px]">
                Une plateforme, cinq métiers couverts
              </h2>
            </div>
            <p className="max-w-md text-[13px] leading-relaxed text-muted-foreground">
              De l'organisation pédagogique à la conformité documentaire, chaque parcours est adossé
              aux plateaux techniques du centre de formation de Bizerte.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {metiers.map((m) => (
              <article
                key={m.title}
                className="group flex flex-col rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-[var(--shadow-lift)]"
              >
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent text-primary transition-transform duration-300 group-hover:scale-110">
                  <m.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-[17px] font-bold leading-snug text-foreground">
                  {m.title}
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{m.desc}</p>
                <div className="mt-auto flex items-center justify-between border-t border-border pt-4 text-[12px]">
                  <span className="font-semibold text-primary">
                    {m.modules} modules disponibles
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Formations à l'affiche */}
      <section className="mx-auto max-w-[1440px] px-6 py-16">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
              <Star className="h-3.5 w-3.5" />
              Sélections prioritaires
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold tracking-tight md:text-[38px]">
              Formations à l'affiche
            </h2>
          </div>
          {isAuthenticated && (
            <Link
              to="/catalogue"
              className="group hidden items-center gap-2 text-sm font-semibold text-primary hover:underline md:inline-flex"
            >
              Consulter le catalogue complet
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          )}
        </div>

        {isLoading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-border bg-card">
                <div className="skeleton aspect-[16/10] w-full" />
                <div className="p-5">
                  <div className="skeleton h-5 w-3/4" />
                  <div className="skeleton mt-3 h-4 w-full" />
                  <div className="skeleton mt-2 h-4 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((f) => {
              const cardInner = (
                <>
                  <div className="relative h-48 w-full overflow-hidden">
                    {f.imageUrl ? (
                      <img
                        src={`${API_URL}${f.imageUrl}`}
                        alt={f.titre}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-primary/10">
                        <span className="font-display text-6xl font-bold text-primary/20">
                          {f.titre?.[0]}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />
                    <span className="absolute left-3 top-3 rounded bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground shadow-sm">
                      {f.categorie || "Général"}
                    </span>
                    <span className="absolute bottom-3 left-3 rounded-md bg-black/45 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur">
                      {f.type === "intra"
                        ? "Intra-entreprise"
                        : f.type === "inter"
                          ? "Inter-entreprise"
                          : f.type || "Catalogue"}
                    </span>
                    <span className="absolute bottom-3 right-3 rounded-md bg-black/45 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur">
                      {f.dureeEnJours ? `${f.dureeEnJours} jours` : "Durée variable"}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-display text-[16px] font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                      {f.titre}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-[12px] leading-relaxed text-muted-foreground">
                      {f.description}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <GraduationCap className="h-3.5 w-3.5 text-primary" />
                        Formation certifiante
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-primary" />
                        Campus Bizerte
                      </span>
                    </div>
                    <div className="mt-auto flex items-end justify-between border-t border-border pt-4">
                      <div>
                        <span className="block text-[9px] uppercase tracking-wider text-muted-foreground">
                          Coût session
                        </span>
                        <span className="font-display text-lg font-bold text-foreground">
                          {f.tarif ? `${f.tarif} DT` : "Sur devis"}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-secondary px-3.5 py-2 text-[11px] font-semibold text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        Voir le programme <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </>
              );

              const cardClass =
                "group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]";

              return isAuthenticated ? (
                <Link key={f.id} to="/formations/$id" params={{ id: f.id }} className={cardClass}>
                  {cardInner}
                </Link>
              ) : (
                <div key={f.id} className={cardClass}>
                  {cardInner}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Campus & raisons */}
      <section className="border-y border-border bg-secondary/40">
        <div className="mx-auto grid max-w-[1440px] gap-10 px-6 py-16 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
              <div className="relative h-64 overflow-hidden rounded-xl bg-accent">
                <div className="paper-grain absolute inset-0 opacity-60" aria-hidden />
                <div className="absolute inset-0 bg-primary/10" />
                <div className="absolute left-[18%] top-[30%] h-px w-[70%] rotate-[18deg] bg-primary/20" />
                <div className="absolute left-[10%] top-[60%] h-px w-[80%] -rotate-[8deg] bg-primary/20" />
                <div className="absolute left-[35%] top-[18%] h-24 w-px rotate-[12deg] bg-primary/15" />
                <div className="absolute left-[62%] top-[22%] h-28 w-px -rotate-[15deg] bg-primary/15" />
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                  <span className="relative flex h-12 w-12 items-center justify-center">
                    <span className="absolute h-full w-full animate-ping rounded-full bg-primary/20" />
                    <span className="relative grid h-10 w-10 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg">
                      <MapPin className="h-5 w-5" />
                    </span>
                  </span>
                </div>
                <div className="absolute left-4 top-4 rounded-lg bg-card/95 px-3 py-2 shadow-sm">
                  <p className="text-[11px] font-bold text-foreground">Campus CFP Bizerte</p>
                  <p className="text-[10px] text-muted-foreground">Rue de Tunis, 7000 Bizerte</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 divide-x divide-border">
                <div className="pr-4">
                  <p className="font-display text-xl font-extrabold text-foreground">3 200 m²</p>
                  <p className="text-[11px] text-muted-foreground">De plateaux techniques</p>
                </div>
                <div className="pl-4">
                  <p className="font-display text-xl font-extrabold text-primary">100%</p>
                  <p className="text-[11px] text-muted-foreground">Conforme CNFCPP & ISO</p>
                </div>
              </div>
            </div>
          </div>
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
              <BadgeCheck className="h-3.5 w-3.5" />
              Label du campus national
            </p>
            <h2 className="mt-2 max-w-xl font-display text-3xl font-bold leading-tight tracking-tight md:text-[38px]">
              Pourquoi choisir le Centre de Formation STEG Bizerte ?
            </h2>
            <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
              Depuis plus de 30 ans, le centre forme l'élite technique des réseaux d'énergie en
              Tunisie et dans la région.
            </p>
            <div className="mt-6 space-y-3">
              {campusPoints.map((p) => (
                <div
                  key={p.title}
                  className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-[var(--shadow-soft)]"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent text-primary">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-foreground">{p.title}</p>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">
                      {p.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-[1440px] px-6 py-16">
        <div className="relative overflow-hidden rounded-2xl bg-primary px-8 py-12 text-white shadow-[var(--shadow-deep)] md:px-12">
          <div className="paper-grain absolute inset-0 opacity-10" aria-hidden />
          <div
            className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-white/10 blur-3xl"
            aria-hidden
          />
          <div className="relative grid gap-8 md:grid-cols-2 md:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md">
                Accompagnement entreprises & filiales
              </span>
              <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight md:text-[36px]">
                Planifiez le plan de formation de vos équipes pour 2025
              </h2>
              <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-white/85">
                La Direction de la Formation de Bizerte élabore des programmes sur-mesure pour les
                directions opérationnelles de la STEG, les entreprises partenaires et les
                industriels conventionnés.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 md:justify-end">
              <Link
                to="/contact"
                className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-primary shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/90"
              >
                Demander une convention
              </Link>
              <Link
                to={
                  isAuthenticated
                    ? user?.role === "admin"
                      ? "/admin"
                      : user?.role === "formateur"
                        ? "/formateur/dashboard"
                        : "/catalogue"
                    : "/connexion"
                }
                className="rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold backdrop-blur-md transition-colors hover:bg-white/20"
              >
                {isAuthenticated
                  ? user?.role === "admin"
                    ? "Administration"
                    : "Mon espace"
                  : "Se connecter"}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}

function SecondaryLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-sm font-semibold text-foreground shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-secondary"
    >
      <BadgeCheck className="h-4 w-4 text-primary" />
      {label}
    </Link>
  );
}
