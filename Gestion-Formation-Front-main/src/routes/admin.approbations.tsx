import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Check, X, Clock, Users, GraduationCap, CalendarDays } from "lucide-react";
import { AdminShell } from "@/components/admin-shell";
import { api } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { Button } from "@/components/ui/button";
import type { UserRef } from "@/lib/api/types";

export const Route = createFileRoute("/admin/approbations")({
  component: AdminApprobations,
});

function AdminApprobations() {
  const queryClient = useQueryClient();

  const {
    data: pendingUsers,
    isLoading,
    error,
  } = useQuery({
    queryKey: queryKeys.pendingUsers,
    queryFn: () => api.get<UserRef[]>("/auth/pending-users"),
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/auth/approve/${id}`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.pendingUsers });
      toast.success("Utilisateur approuvé");
    },
    onError: () => toast.error("Erreur lors de l'approbation"),
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/auth/reject/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.pendingUsers });
      toast.success("Inscription rejetée");
    },
    onError: () => toast.error("Erreur lors du rejet"),
  });

  const demandes = pendingUsers || [];
  const todayKey = new Date().toDateString();
  const todayCount = demandes.filter(
    (u) => u.createdAt && new Date(u.createdAt).toDateString() === todayKey,
  ).length;
  const participantsCount = demandes.filter((u) => u.role === "participant").length;
  const formateursCount = demandes.filter((u) => u.role === "formateur").length;

  return (
    <AdminShell
      title="Validation des demandes d'accès"
      subtitle="Examinez les nouvelles demandes d'inscription et accordez ou refusez l'accès à la plateforme de formation."
    >
      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-12 text-center">
          <X className="mx-auto h-8 w-8 text-destructive" />
          <p className="mt-4 font-medium text-destructive">Erreur de chargement</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {error instanceof Error
              ? error.message
              : "Impossible de récupérer les inscriptions en attente."}
          </p>
        </div>
      ) : !pendingUsers || pendingUsers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center shadow-[var(--shadow-soft)]">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-secondary">
            <Clock className="h-7 w-7 text-muted-foreground" />
          </span>
          <p className="mt-4 text-sm text-muted-foreground">Aucune inscription en attente</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Demandes en attente",
                value: demandes.length,
                hint: "À traiter par l'administration",
                icon: Clock,
                tint: "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
              },
              {
                label: "Reçues aujourd'hui",
                value: todayCount,
                hint: "Nouvelles demandes du jour",
                icon: CalendarDays,
                tint: "bg-primary/10 text-primary",
              },
              {
                label: "Participants",
                value: participantsCount,
                hint: "Demandes d'accès participant",
                icon: Users,
                tint: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
              },
              {
                label: "Formateurs",
                value: formateursCount,
                hint: "Demandes d'accès formateur",
                icon: GraduationCap,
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
                <h2 className="font-display text-base font-bold">Demandes en attente</h2>
                <p className="text-xs text-muted-foreground">
                  Validez ou rejetez les accès à la plateforme.
                </p>
              </div>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                {demandes.length} à traiter
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-secondary/60 text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Utilisateur</th>
                    <th className="px-6 py-3 font-semibold">Rôle</th>
                    <th className="px-6 py-3 font-semibold">Date de demande</th>
                    <th className="px-6 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {demandes.map((u: UserRef) => (
                    <tr
                      key={u.id}
                      className="border-t border-border transition-colors hover:bg-secondary/40"
                    >
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-[10px] font-bold uppercase text-white">
                            {u.username?.slice(0, 2) || "?"}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-foreground">{u.username}</p>
                            <p className="truncate text-[11px] text-muted-foreground">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-semibold capitalize text-primary">
                          {u.role}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-muted-foreground">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString("fr-FR") : "—"}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            onClick={() => approveMutation.mutate(u.id)}
                            disabled={approveMutation.isPending}
                            className="rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                          >
                            <Check className="h-4 w-4" /> Approuver
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              if (window.confirm("Rejeter cette inscription ?"))
                                rejectMutation.mutate(u.id);
                            }}
                            disabled={rejectMutation.isPending}
                            className="rounded-lg text-destructive hover:bg-destructive/10"
                          >
                            <X className="h-4 w-4" /> Rejeter
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
