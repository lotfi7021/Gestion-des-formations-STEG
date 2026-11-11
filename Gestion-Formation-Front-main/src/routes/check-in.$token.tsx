import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, CheckCircle2, Clock, Loader2, MapPin } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api/errors";
import { checkIn, getCheckInInfo, type CheckInInfo } from "@/lib/api/checkin";
import { queryKeys } from "@/lib/api/query-keys";
import { requireAuth } from "@/lib/route-auth";

export const Route = createFileRoute("/check-in/$token")({
  beforeLoad: () => {
    requireAuth(["participant"]);
  },
  head: () => ({
    meta: [{ title: "Pointage — steg_form" }],
  }),
  component: CheckInPage,
});

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function CheckInPage() {
  const { token } = Route.useParams();
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: queryKeys.checkIn(token),
    queryFn: () => getCheckInInfo(token),
    retry: false,
  });

  const mutation = useMutation({
    mutationFn: () => checkIn(token),
    onSuccess: (result) => {
      const next: CheckInInfo = {
        session: result.session,
        alreadyCheckedIn: true,
        heureArrivee: result.heureArrivee,
      };
      queryClient.setQueryData(queryKeys.checkIn(token), next);
      toast.success("Présence enregistrée");
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Impossible d'enregistrer votre présence"));
    },
  });

  return (
    <PageShell>
      <main className="mx-auto max-w-4xl px-4 py-12">
        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-lift)]">
          <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
            {/* Panneau émargement */}
            <div className="relative flex flex-col justify-between overflow-hidden bg-primary p-8 text-white">
              <span className="pointer-events-none absolute inset-0 opacity-10 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:18px_18px]" />
              <div className="relative">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/15 backdrop-blur">
                  <CheckCircle2 className="h-7 w-7" />
                </span>
                <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.2em] text-white/70">
                  Émargement numérique · CFP Bizerte
                </p>
                <h1 className="mt-2 font-display text-2xl font-extrabold leading-tight text-white">
                  Pointage de présence
                </h1>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-white/70">
                  Confirmez votre arrivée pour cette session. Votre émargement est horodaté et
                  transmis à l'administration.
                </p>
              </div>
              <div className="relative mt-8 space-y-2 rounded-2xl bg-white/10 p-4 text-[11px] backdrop-blur-sm">
                <p className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Lien sécurisé à usage
                  unique
                </p>
                <p className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky" /> Feuille de présence mise à
                  jour en direct
                </p>
              </div>
            </div>

            {/* Détails & action */}
            <div className="p-8">
              {isLoading ? (
                <div className="flex justify-center py-16">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : error ? (
                <div className="space-y-3 py-6 text-center">
                  <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/40">
                    <Clock className="h-7 w-7" />
                  </div>
                  <p className="text-lg font-semibold text-foreground">Lien invalide</p>
                  <p className="text-sm text-muted-foreground">
                    {getErrorMessage(error, "Ce lien de pointage n'est plus valable.")}
                  </p>
                  <Button asChild variant="outline" className="rounded-xl">
                    <Link to="/mes-formations">Voir mes formations</Link>
                  </Button>
                </div>
              ) : data ? (
                <div className="space-y-5">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Session concernée
                    </p>
                    <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight text-foreground">
                      {data.session.titre}
                    </h2>
                  </div>

                  <div className="divide-y divide-border rounded-2xl border border-border bg-secondary/30">
                    <p className="flex items-center gap-3 px-4 py-3 text-sm text-foreground">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-card text-primary">
                        <CalendarDays className="h-4 w-4" />
                      </span>
                      <span>
                        {formatDate(data.session.dateDebut)}
                        {data.session.dateFin &&
                          new Date(data.session.dateFin).toDateString() !==
                            new Date(data.session.dateDebut).toDateString() && (
                            <> au {formatDate(data.session.dateFin)}</>
                          )}
                      </span>
                    </p>
                    {data.session.heureDebut && (
                      <p className="flex items-center gap-3 px-4 py-3 text-sm text-foreground">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-card text-primary">
                          <Clock className="h-4 w-4" />
                        </span>
                        {data.session.heureDebut}
                        {data.session.heureFin ? ` - ${data.session.heureFin}` : ""}
                      </p>
                    )}
                    {(data.session.lieu || data.session.salle) && (
                      <p className="flex items-center gap-3 px-4 py-3 text-sm text-foreground">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-card text-primary">
                          <MapPin className="h-4 w-4" />
                        </span>
                        {[data.session.lieu, data.session.salle].filter(Boolean).join(" - ")}
                      </p>
                    )}
                  </div>

                  {data.alreadyCheckedIn ? (
                    <div className="flex flex-col items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center dark:border-emerald-800/60 dark:bg-emerald-950/40">
                      <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                      <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                        Présence déjà enregistrée
                      </p>
                      {data.heureArrivee && (
                        <p className="text-sm text-emerald-700 dark:text-emerald-300">
                          Arrivée à {data.heureArrivee}
                        </p>
                      )}
                    </div>
                  ) : (
                    <Button
                      className="w-full shadow-[var(--shadow-lift)]"
                      variant="brand"
                      size="lg"
                      onClick={() => mutation.mutate()}
                      disabled={mutation.isPending}
                    >
                      {mutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Enregistrement...
                        </>
                      ) : (
                        "Confirmer ma présence"
                      )}
                    </Button>
                  )}

                  <div className="text-center">
                    <Link
                      to="/mes-formations"
                      className="text-xs font-semibold text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
                    >
                      Voir mes formations
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </main>
    </PageShell>
  );
}
