import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Mail,
  MapPin,
  Phone,
  Search,
  Star,
  X,
} from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { getFormations } from "@/lib/api/formations";
import { API_URL } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { requireAuth } from "@/lib/route-auth";

/** Construit la liste de boutons : 1 … 4 5 6 … 12 (ellipses intelligentes). */
function pageNumbers(current: number, total: number): (number | "…")[] {
  const pages: (number | "…")[] = [];
  const push = (n: number | "…") => pages.push(n);

  if (total <= 7) {
    for (let i = 1; i <= total; i++) push(i);
    return pages;
  }

  push(1);
  if (current > 3) push("…");
  for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) push(i);
  if (current < total - 2) push("…");
  push(total);
  return pages;
}

export const Route = createFileRoute("/catalogue")({
  beforeLoad: () => {
    requireAuth();
  },
  validateSearch: (search: Record<string, unknown>): { page?: number } => ({
    page: search.page ? Number(search.page) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Catalogue — steg_form" },
      {
        name: "description",
        content: "Toutes les formations STEG : habilitations, sécurité, gaz, normes, soft skills.",
      },
    ],
  }),
  component: CataloguePage,
});

/** Nombre de formations par page. */
const PAGE_SIZE = 9;

function CataloguePage() {
  const navigate = useNavigate();
  const { data: formations, isLoading } = useQuery({
    queryKey: queryKeys.formations,
    queryFn: () => getFormations(),
  });
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("Toutes");

  // Page courante synchronisée avec l'URL (?page=2) — partageable et robuste au back/forward
  const pageParam = Route.useSearch().page;
  const page = Math.max(1, Number(pageParam) || 1);

  const categories = useMemo(
    () => [
      "Toutes",
      ...Array.from(new Set((formations ?? []).map((f) => f.categorie).filter(Boolean))),
    ],
    [formations],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    (formations ?? []).forEach((f) => {
      const key = f.categorie || "Général";
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [formations]);

  const filtered = useMemo(
    () =>
      (formations ?? []).filter(
        (f) =>
          (cat === "Toutes" || f.categorie === cat) &&
          (q === "" || `${f.titre} ${f.description}`.toLowerCase().includes(q.toLowerCase())),
      ),
    [formations, q, cat],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  // Si l'URL pointe vers une page qui n'existe plus (recherche/filtre réduits), on revient à 1
  useEffect(() => {
    if (page > totalPages) navigate({ to: "/catalogue", search: { page: 1 }, replace: true });
  }, [page, totalPages, navigate]);

  const paginated = useMemo(
    () => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filtered, page],
  );

  const goToPage = (p: number) => {
    navigate({ to: "/catalogue", search: { page: p }, replace: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetFilters = () => {
    setQ("");
    setCat("Toutes");
    goToPage(1);
  };

  return (
    <PageShell>
      {/* En-tête catalogue */}
      <section className="mx-auto max-w-[1440px] px-6 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Link to="/" className="transition-colors hover:text-primary">
              Accueil
            </Link>
            <ChevronRight className="h-3 w-3" />
            <span>Catalogue Opérationnel</span>
            <ChevronRight className="h-3 w-3" />
            <span className="font-medium text-foreground">Bizerte Campus</span>
          </nav>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-[10px] font-semibold text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Exercice Annuel 2025 · Filière Énergie / IT
          </span>
        </div>

        <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-primary-foreground">
                Centre d'excellence Bizerte
              </span>
              <span className="text-[11px] text-muted-foreground">Réf. Normative STEG-DF-2025</span>
            </div>
            <h1 className="mt-3 font-display text-[34px] font-extrabold tracking-tight text-foreground md:text-[42px]">
              {isLoading
                ? "Chargement du catalogue…"
                : `${filtered.length} formation${filtered.length > 1 ? "s" : ""} à explorer`}
            </h1>
            <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
              Renforcez les aptitudes des agents d'exploitation, techniciens réseaux et encadrants
              opérationnels. Cursus certifiants agréés par le Ministère de la Formation
              Professionnelle et de l'Emploi (CNFCPP), dispensés au Centre de Bizerte.
            </p>
          </div>
          <div className="flex shrink-0 overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-soft)]">
            <div className="border-r border-border px-6 py-3">
              <p className="font-display text-2xl font-extrabold text-foreground">98.4%</p>
              <p className="text-[10px] text-muted-foreground">Taux de réussite</p>
            </div>
            <div className="px-6 py-3">
              <p className="font-display text-2xl font-extrabold text-foreground">1 420</p>
              <p className="text-[10px] text-muted-foreground">Stagiaires formés / an</p>
            </div>
          </div>
        </div>

        {/* Recherche */}
        <div className="mt-7 flex overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-soft)]">
          <div className="flex flex-1 items-center gap-2.5 px-4">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Rechercher une formation, une habilitation ou un mot-clé (ex. SCADA, B2V, Polyéthylène)…"
              className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/70"
            />
            {q !== "" && (
              <button
                onClick={() => setQ("")}
                aria-label="Effacer la recherche"
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <button
            onClick={() => goToPage(1)}
            className="m-1.5 shrink-0 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Rechercher
          </button>
        </div>

        {/* Chips filières */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {categories.map((c) => {
            const count = c === "Toutes" ? (formations?.length ?? 0) : categoryCounts[c] || 0;
            const active = cat === c;
            return (
              <button
                key={c}
                onClick={() => {
                  setCat(c);
                  goToPage(1);
                }}
                className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-all ${
                  active
                    ? "bg-primary text-primary-foreground shadow-[var(--shadow-soft)]"
                    : "border border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-primary"
                }`}
              >
                {c === "Toutes" ? "Toutes les filières" : c}{" "}
                <span
                  className={active ? "text-primary-foreground/70" : "text-muted-foreground/70"}
                >
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Ligne filtres */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2.5 shadow-[var(--shadow-soft)]">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            <Star className="h-3.5 w-3.5" /> Filtres
          </span>
          <div className="flex items-center gap-3 text-[12px] text-muted-foreground">
            {(q !== "" || cat !== "Toutes") && (
              <button
                onClick={resetFilters}
                className="font-semibold text-primary transition-colors hover:underline"
              >
                Réinitialiser
              </button>
            )}
            <span>
              Affichage{" "}
              <strong className="text-foreground">
                {filtered.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1} à{" "}
                {Math.min(page * PAGE_SIZE, filtered.length)}
              </strong>{" "}
              sur <strong className="text-foreground">{filtered.length}</strong>
            </span>
          </div>
        </div>
      </section>

      {/* Grille + rail latéral */}
      <section className="mx-auto max-w-[1440px] px-6 pb-20 pt-6">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            {isLoading ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="overflow-hidden rounded-2xl border border-border bg-card">
                    <div className="skeleton aspect-[16/10] w-full" />
                    <div className="p-5">
                      <div className="skeleton h-4 w-1/3" />
                      <div className="skeleton mt-3 h-6 w-3/4" />
                      <div className="skeleton mt-2 h-4 w-full" />
                      <div className="skeleton mt-6 h-5 w-1/4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : paginated.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
                <p className="text-sm text-muted-foreground">
                  Aucune formation ne correspond à votre recherche.
                </p>
                {(q !== "" || cat !== "Toutes") && (
                  <button
                    onClick={resetFilters}
                    className="mt-4 text-sm font-semibold text-primary hover:underline"
                  >
                    Réinitialiser les filtres
                  </button>
                )}
              </div>
            ) : (
              <div key={page} className="grid gap-5 sm:grid-cols-2">
                {paginated.map((f) => (
                  <Link
                    key={f.id}
                    to="/formations/$id"
                    params={{ id: f.id }}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[var(--shadow-lift)]"
                  >
                    <div className="relative h-40 overflow-hidden bg-primary/10">
                      {f.imageUrl ? (
                        <img
                          src={`${API_URL}${f.imageUrl}`}
                          alt={f.titre}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <span className="font-display text-5xl font-bold text-primary/20">
                            {f.titre[0]}
                          </span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />
                      <span className="absolute left-3 top-3 rounded bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground shadow-sm">
                        {f.categorie || "Général"}
                      </span>
                      <span className="absolute bottom-3 left-3 rounded bg-black/45 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur">
                        {f.type === "intra"
                          ? "Intra"
                          : f.type === "inter"
                            ? "Inter"
                            : f.type || "Catalogue"}
                      </span>
                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded bg-black/45 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur">
                        <Clock className="h-3 w-3" />
                        {f.dureeEnJours ? `${f.dureeEnJours} jours` : "Variable"}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="font-display text-[15px] font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                        {f.titre}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-[12px] leading-relaxed text-muted-foreground">
                        {f.description}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-primary" />
                          {f.dureeEnJours ? `${f.dureeEnJours} jours` : "—"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-primary" />
                          Bizerte Campus
                        </span>
                      </div>
                      <div className="mt-auto flex items-end justify-between border-t border-border pt-4">
                        <div>
                          <span className="block text-[9px] uppercase tracking-wider text-muted-foreground">
                            Coût session
                          </span>
                          <span className="font-display text-[17px] font-bold text-foreground">
                            {f.tarif ? `${f.tarif} DT` : "Sur devis"}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-[11px] font-semibold text-primary-foreground transition-all group-hover:brightness-110">
                          Voir le programme <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-[var(--shadow-soft)]">
                <span className="text-[12px] text-muted-foreground">
                  Page {page} sur {totalPages}
                </span>
                <nav aria-label="Pagination" className="flex items-center gap-1.5">
                  <button
                    onClick={() => goToPage(page - 1)}
                    disabled={page <= 1}
                    aria-label="Page précédente"
                    className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-card text-foreground transition-all hover:border-primary/40 hover:text-primary disabled:opacity-40 disabled:hover:border-border disabled:hover:text-foreground"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  {pageNumbers(page, totalPages).map((p, idx) =>
                    p === "…" ? (
                      <span key={`ellipsis-${idx}`} className="px-1 text-sm text-muted-foreground">
                        …
                      </span>
                    ) : (
                      <button
                        key={p}
                        onClick={() => goToPage(p as number)}
                        aria-current={p === page ? "page" : undefined}
                        className={`h-9 min-w-9 rounded-lg px-2.5 text-[12px] font-semibold transition-all ${
                          p === page
                            ? "bg-primary text-primary-foreground shadow-[var(--shadow-soft)]"
                            : "border border-border bg-card text-foreground hover:border-primary/40 hover:text-primary"
                        }`}
                      >
                        {p}
                      </button>
                    ),
                  )}

                  <button
                    onClick={() => goToPage(page + 1)}
                    disabled={page >= totalPages}
                    aria-label="Page suivante"
                    className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-card text-foreground transition-all hover:border-primary/40 hover:text-primary disabled:opacity-40 disabled:hover:border-border disabled:hover:text-foreground"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </nav>
              </div>
            )}
          </div>

          {/* Rail latéral */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-foreground">
                <Phone className="h-5 w-5" />
              </span>
              <p className="mt-4 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Service inscriptions & conventions
              </p>
              <h2 className="mt-1 font-display text-lg font-bold text-foreground">
                Direction CFP Bizerte
              </h2>
              <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
                Une question sur la prise en charge CNFCPP, l'ouverture d'une session ou la
                convention de formation ? Contactez notre cellule dédiée.
              </p>
              <div className="mt-4 space-y-2 text-[12px]">
                <a
                  href="tel:+21672431000"
                  className="flex items-center gap-2.5 rounded-lg bg-secondary px-3 py-2 text-foreground transition-colors hover:bg-accent"
                >
                  <Phone className="h-4 w-4 shrink-0 text-primary" />
                  +216 72 431 000 (Poste 412)
                </a>
                <a
                  href="mailto:cfp.bizerte@steg.com.tn"
                  className="flex items-center gap-2.5 rounded-lg bg-secondary px-3 py-2 text-foreground transition-colors hover:bg-accent"
                >
                  <Mail className="h-4 w-4 shrink-0 text-primary" />
                  cfp.bizerte@steg.com.tn
                </a>
                <div className="flex items-start gap-2.5 rounded-lg bg-secondary px-3 py-2 text-foreground">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  Bâtiment Accueil, Campus Bizerte, Rue de Tunis
                </div>
              </div>
              <Link
                to="/contact"
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Building2 className="h-4 w-4" /> Demander un devis / convention
              </Link>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
              <div className="flex items-start gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent text-primary">
                  <Star className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-sm font-bold text-foreground">
                    Agrément National
                  </h3>
                  <p className="text-[10px] text-muted-foreground">
                    Ministère de l'Emploi · CNFCPP
                  </p>
                </div>
              </div>
              <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">
                Toutes les formations techniques et réglementaires dispensées par le Centre de
                Bizerte sont éligibles aux mécanismes de récupération de la Taxe de Formation
                Professionnelle (TFP) et des droits de tirage direct.
              </p>
              <div className="mt-4 flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                <span>Sessions 2025 programmées</span>
                <span className="font-semibold text-primary">82% réservées</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                <div className="h-full w-[82%] rounded-full bg-primary" />
              </div>
            </div>

            <div className="rounded-2xl border border-amber-200/70 bg-amber-50/70 p-5 dark:border-amber-800/50 dark:bg-amber-950/30">
              <div className="flex items-start gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300">
                  <CalendarDays className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-sm font-bold text-amber-900 dark:text-amber-200">
                    Besoin d'un recyclage urgent ?
                  </h3>
                  <p className="mt-1 text-[12px] leading-relaxed text-amber-900/80 dark:text-amber-300/80">
                    Pour les habilitations dont l'échéance est inférieure à 30 jours, accédez à la
                    procédure d'inscription prioritaire inter-directions.
                  </p>
                  <Link
                    to="/contact"
                    className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-amber-800 hover:underline dark:text-amber-300"
                  >
                    Signaler une urgence habilitation <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </PageShell>
  );
}
