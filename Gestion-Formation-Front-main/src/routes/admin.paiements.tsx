import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  Loader2,
  Wallet,
  CheckCircle,
  XCircle,
  Calendar,
  Euro,
  AlertTriangle,
  Clock,
  Landmark,
} from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin-shell";
import { queryKeys } from "@/lib/api/query-keys";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getPendingInscriptions,
  getConfirmedInscriptions,
  confirmPayment,
  rejectInscription,
  type Inscription,
} from "@/lib/api/inscriptions";

export const Route = createFileRoute("/admin/paiements")({
  component: AdminPaiementsPage,
});

function AdminPaiementsPage() {
  const queryClient = useQueryClient();
  const [refuseDialogId, setRefuseDialogId] = useState<string | null>(null);

  const { data: inscriptions, isLoading } = useQuery({
    queryKey: queryKeys.pendingInscriptions,
    queryFn: getPendingInscriptions,
  });

  const { data: confirmed } = useQuery({
    queryKey: queryKeys.confirmedInscriptions,
    queryFn: getConfirmedInscriptions,
  });

  const confirmMutation = useMutation({
    mutationFn: (id: string) => confirmPayment(id),
    onSuccess: () => {
      toast.success("Paiement confirmé ! L'inscription a été validée.");
      queryClient.invalidateQueries({ queryKey: queryKeys.pendingInscriptions });
      queryClient.invalidateQueries({ queryKey: queryKeys.confirmedInscriptions });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erreur lors de la confirmation");
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => rejectInscription(id),
    onSuccess: () => {
      toast.success("Inscription refusée.");
      setRefuseDialogId(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.pendingInscriptions });
      queryClient.invalidateQueries({ queryKey: queryKeys.confirmedInscriptions });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erreur lors du refus");
    },
  });

  const enAttente = inscriptions || [];
  const confirmees = confirmed || [];
  const montantEnAttente = enAttente.reduce((sum, ins) => sum + (Number(ins.montant) || 0), 0);
  const montantEncaisse = confirmees.reduce((sum, ins) => sum + (Number(ins.montant) || 0), 0);

  return (
    <AdminShell
      title="Trésorerie & paiements"
      subtitle="Suivez les frais pédagogiques : encaissements au guichet du CFP Bizerte, confirmations et historique des règlements."
    >
      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "En attente",
                value: enAttente.length,
                hint: "Inscriptions à encaisser",
                icon: Clock,
                tint: "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
              },
              {
                label: "Montant en attente",
                value: `${montantEnAttente.toLocaleString()} DT`,
                hint: "Total à recouvrer",
                icon: Wallet,
                tint: "bg-primary/10 text-primary",
              },
              {
                label: "Paiements confirmés",
                value: confirmees.length,
                hint: "Inscriptions validées",
                icon: CheckCircle,
                tint: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
              },
              {
                label: "Total encaissé",
                value: `${montantEncaisse.toLocaleString()} DT`,
                hint: "Paiements espèces reçus",
                icon: Landmark,
                tint: "bg-secondary text-muted-foreground",
              },
            ].map((k) => (
              <div
                key={k.label}
                className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {k.label}
                    </p>
                    <p className="mt-1.5 font-display text-[30px] font-extrabold leading-none tabular-nums text-foreground">
                      {k.value}
                    </p>
                  </div>
                  <span className={`grid h-10 w-10 place-items-center rounded-xl ${k.tint}`}>
                    <k.icon className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-3 text-[11px] text-muted-foreground">{k.hint}</p>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-soft)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
              <div>
                <h2 className="font-display text-base font-bold">À encaisser</h2>
                <p className="text-xs text-muted-foreground">
                  Inscriptions en attente de paiement en espèces.
                </p>
              </div>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                {enAttente.length} en attente
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-sm">
                <thead className="bg-secondary/60 text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Participant</th>
                    <th className="px-6 py-3 font-semibold">Formation</th>
                    <th className="px-6 py-3 font-semibold">Montant</th>
                    <th className="px-6 py-3 font-semibold">Inscription</th>
                    <th className="px-6 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {enAttente.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-14 text-center">
                        <Wallet className="mx-auto h-8 w-8 text-muted-foreground/60" />
                        <p className="mt-3 font-display text-sm font-semibold text-foreground">
                          Aucun paiement en attente
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Toutes les inscriptions ont été traitées.
                        </p>
                      </td>
                    </tr>
                  )}
                  {enAttente.map((ins: Inscription) => {
                    const s = ins.session;
                    const u = ins.user;
                    const d = new Date(s.dateDebut);
                    return (
                      <tr
                        key={ins.id}
                        className="border-t border-border transition-colors hover:bg-secondary/40"
                      >
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-[10px] font-bold text-white">
                              {u.prenom?.[0]}
                              {u.nom?.[0]}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-foreground">
                                {u.prenom} {u.nom}
                              </p>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {u.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-3.5">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {s.formation?.titre || "Formation"}
                          </p>
                          <p className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            {d.toLocaleDateString("fr-FR", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        </td>
                        <td className="px-6 py-3.5">
                          <p className="text-xs font-bold tabular-nums text-foreground">
                            {Number(ins.montant).toLocaleString()} DT
                          </p>
                          <p className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                            <Euro className="h-3 w-3" /> Espèces
                          </p>
                        </td>
                        <td className="px-6 py-3.5 text-[11px] text-muted-foreground">
                          {new Date(ins.dateInscription).toLocaleDateString("fr-FR")}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              className="gap-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                              disabled={confirmMutation.isPending || rejectMutation.isPending}
                              onClick={() => confirmMutation.mutate(ins.id)}
                            >
                              <CheckCircle className="h-4 w-4" />
                              Paiement reçu
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-1.5 rounded-lg text-destructive hover:bg-destructive/10 hover:text-destructive"
                              disabled={confirmMutation.isPending || rejectMutation.isPending}
                              onClick={() => setRefuseDialogId(ins.id)}
                            >
                              <XCircle className="h-4 w-4" />
                              Refuser
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {confirmees.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-soft)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
                <div>
                  <h2 className="font-display text-base font-bold">Historique des paiements</h2>
                  <p className="text-xs text-muted-foreground">
                    Inscriptions validées et encaissements espèces.
                  </p>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                  {confirmees.length} confirmé{confirmees.length > 1 ? "s" : ""}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-sm">
                  <thead className="bg-secondary/60 text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-6 py-3 font-semibold">Participant</th>
                      <th className="px-6 py-3 font-semibold">Formation</th>
                      <th className="px-6 py-3 font-semibold">Montant</th>
                      <th className="px-6 py-3 font-semibold">Payé le</th>
                      <th className="px-6 py-3 font-semibold">Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {confirmees.map((ins: Inscription) => {
                      const s = ins.session;
                      const u = ins.user;
                      return (
                        <tr
                          key={ins.id}
                          className="border-t border-border transition-colors hover:bg-secondary/40"
                        >
                          <td className="px-6 py-3.5">
                            <div className="flex items-center gap-3">
                              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300">
                                <CheckCircle className="h-4 w-4" />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-foreground">
                                  {u.prenom} {u.nom}
                                </p>
                                <p className="truncate text-[11px] text-muted-foreground">
                                  {u.email}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-3.5 text-xs text-foreground">
                            {s.formation?.titre || "Formation"}
                          </td>
                          <td className="px-6 py-3.5 text-xs font-bold tabular-nums text-foreground">
                            {Number(ins.montant).toLocaleString()} DT
                          </td>
                          <td className="px-6 py-3.5 text-[11px] text-muted-foreground">
                            {ins.datePaiement
                              ? new Date(ins.datePaiement).toLocaleDateString("fr-FR")
                              : "—"}
                          </td>
                          <td className="px-6 py-3.5">
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Payé
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      <Dialog open={refuseDialogId !== null} onOpenChange={() => setRefuseDialogId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-lg font-bold text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Refuser l'inscription
            </DialogTitle>
            <DialogDescription className="space-y-3 pt-3">
              <p>Êtes-vous sûr de vouloir refuser cette inscription ?</p>
              <p className="text-xs text-muted-foreground">
                L'utilisateur verra le statut "Refusé" dans ses formations et pourra se réinscrire
                ultérieurement.
              </p>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRefuseDialogId(null)}>
              Annuler
            </Button>
            <Button
              variant="destructive"
              disabled={rejectMutation.isPending}
              onClick={() => refuseDialogId && rejectMutation.mutate(refuseDialogId)}
            >
              {rejectMutation.isPending ? "..." : "Confirmer le refus"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
