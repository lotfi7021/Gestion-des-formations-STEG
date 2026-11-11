import { createFileRoute } from "@tanstack/react-router";
import {
  Download,
  Plus,
  Loader2,
  Pencil,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Users,
  UserCheck,
  UserX,
  Search,
  Phone,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin-shell";
import {
  getParticipants,
  createParticipant,
  updateParticipant,
  deleteParticipant,
  toggleUserActive,
  type Participant,
} from "@/lib/api/users";
import { queryKeys } from "@/lib/api/query-keys";
import { getErrorMessage } from "@/lib/api/errors";
import { Button } from "@/components/ui/button";
import { API_URL } from "@/lib/api/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { employeSchema, type EmployeData } from "@/lib/validations";

export const Route = createFileRoute("/admin/participants")({
  component: AdminParticipants,
});

const emptyForm = {
  nom: "",
  prenom: "",
  email: "",
  telephone: "",
  poste: "",
  departement: "",
  entrepriseText: "",
};

function AdminParticipants() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const form = useForm<EmployeData>({
    resolver: zodResolver(employeSchema),
    defaultValues: emptyForm,
  });

  const { data: participants, isLoading } = useQuery({
    queryKey: queryKeys.participants,
    queryFn: getParticipants,
  });
  const allParticipants = participants || [];
  const activeCount = allParticipants.filter((p) => p.isActive).length;
  const inactiveCount = allParticipants.length - activeCount;
  const withPhone = allParticipants.filter((p) => Boolean(p.telephone)).length;
  const statusFilters = [
    { key: "all" as const, label: "Tous", count: allParticipants.length },
    { key: "active" as const, label: "Actifs", count: activeCount },
    { key: "inactive" as const, label: "Inactifs", count: inactiveCount },
  ];
  const filtered = allParticipants.filter((p) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !search ||
      p.nom.toLowerCase().includes(q) ||
      p.prenom.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q);
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && p.isActive) ||
      (statusFilter === "inactive" && !p.isActive);
    return matchesSearch && matchesStatus;
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      const { entrepriseText, ...rest } = form.getValues();
      const payload = { ...rest, entrepriseText: entrepriseText || undefined };
      return editingId ? updateParticipant(editingId, payload) : createParticipant(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.participants });
      setOpen(false);
      setEditingId(null);
      form.reset(emptyForm);
      toast.success(
        editingId ? "Participant modifié" : "Participant ajouté — email de connexion envoyé",
      );
    },
    onError: (err: Error) => {
      toast.error(getErrorMessage(err, "Erreur lors de l'enregistrement"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteParticipant(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.participants });
      setDeleteId(null);
      toast.success("Participant supprimé");
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.participants });
      setDeleteId(null);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      toggleUserActive(id, isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.participants });
      toast.success("Statut mis à jour");
    },
    onError: () => toast.error("Erreur lors de la mise à jour"),
  });

  const openCreate = () => {
    setEditingId(null);
    form.reset(emptyForm);
    setOpen(true);
  };

  const openEdit = (p: Participant) => {
    setEditingId(p.id);
    form.reset({
      nom: p.nom,
      prenom: p.prenom,
      email: p.email,
      poste: "",
      departement: "",
      telephone: p.telephone || "",
      entrepriseText: "",
    });
    setOpen(true);
  };

  return (
    <AdminShell
      title="Répertoire des participants"
      subtitle="Consultez les apprenants du CFP Bizerte, gérez leurs accès et suivez leur progression dans les formations."
      actions={
        <>
          <Button variant="outline" size="sm" className="rounded-xl">
            <Download className="h-4 w-4" /> Exporter
          </Button>
          <Dialog
            open={open}
            onOpenChange={(v) => {
              setOpen(v);
              if (!v) {
                setEditingId(null);
                form.reset(emptyForm);
              }
            }}
          >
            <DialogTrigger asChild>
              <Button size="sm" variant="brand" onClick={openCreate}>
                <Plus className="h-4 w-4" /> Ajouter
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="font-display text-lg font-bold">
                  {editingId ? "Modifier le participant" : "Nouveau participant"}
                </DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(() => saveMutation.mutate())}
                  className="space-y-4"
                >
                  <div className="rounded-lg border border-dashed border-muted-foreground/30 bg-muted/20 p-3">
                    <p className="text-xs text-muted-foreground">
                      Un email avec les identifiants de connexion sera envoyé automatiquement.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <FormField
                      control={form.control}
                      name="nom"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nom</FormLabel>
                          <FormControl>
                            <Input placeholder="ex : Dupont" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="prenom"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Prénom</FormLabel>
                          <FormControl>
                            <Input placeholder="ex : Jean" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="ex : jean.dupont@entreprise.fr"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="telephone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Téléphone</FormLabel>
                        <FormControl>
                          <Input placeholder="+216XXXXXXXX" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    variant="brand"
                    className="w-full"
                    disabled={saveMutation.isPending}
                  >
                    {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    {editingId ? "Enregistrer les modifications" : "Ajouter le participant"}
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </>
      }
    >
      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Participants",
                value: allParticipants.length,
                hint: "Comptes enregistrés",
                icon: Users,
                tint: "bg-primary/10 text-primary",
              },
              {
                label: "Actifs",
                value: activeCount,
                hint: "Accès autorisé",
                icon: UserCheck,
                tint: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
              },
              {
                label: "Inactifs",
                value: inactiveCount,
                hint: "Accès suspendu",
                icon: UserX,
                tint: "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300",
              },
              {
                label: "Téléphones renseignés",
                value: withPhone,
                hint: "Coordonnées complètes",
                icon: Phone,
                tint: "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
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

          <div className="rounded-2xl border border-border bg-card p-3 shadow-[var(--shadow-soft)]">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[240px] flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Rechercher par nom, prénom ou e-mail…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-secondary/40 pl-9 pr-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-sky focus:bg-card focus:ring-[3px] focus:ring-sky/25"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1 rounded-xl bg-secondary/60 p-1">
                {statusFilters.map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setStatusFilter(f.key)}
                    className={
                      "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors " +
                      (statusFilter === f.key
                        ? "bg-card text-foreground shadow-[var(--shadow-soft)]"
                        : "text-muted-foreground hover:text-foreground")
                    }
                  >
                    {f.label}
                    <span
                      className={
                        "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums " +
                        (statusFilter === f.key
                          ? "bg-accent text-primary"
                          : "bg-card/70 text-muted-foreground")
                      }
                    >
                      {f.count}
                    </span>
                  </button>
                ))}
              </div>
              <span className="ml-auto text-xs font-medium text-muted-foreground">
                {filtered.length} participant{filtered.length > 1 ? "s" : ""}
              </span>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-soft)]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead className="bg-secondary/60 text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Participant</th>
                    <th className="px-4 py-3 font-semibold">Email</th>
                    <th className="px-4 py-3 font-semibold">Téléphone</th>
                    <th className="px-4 py-3 font-semibold">Rôle</th>
                    <th className="px-4 py-3 font-semibold">Statut</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-14 text-center">
                        <p className="font-display text-sm font-semibold text-foreground">
                          Aucun participant trouvé
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {allParticipants.length === 0
                            ? "Aucun participant pour le moment."
                            : "Aucun résultat pour cette recherche."}
                        </p>
                      </td>
                    </tr>
                  )}
                  {filtered.map((p: Participant) => (
                    <tr
                      key={p.id}
                      className="border-t border-border transition-colors hover:bg-secondary/40"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-primary text-[11px] font-bold text-white">
                            {p.avatarUrl ? (
                              <img
                                src={`${API_URL}${p.avatarUrl}`}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <>
                                {p.prenom?.[0]}
                                {p.nom?.[0]}
                              </>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-foreground">
                              {p.prenom} {p.nom}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              @{p.username}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{p.email}</td>
                      <td className="px-4 py-3">
                        {p.telephone ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Phone className="h-3 w-3" /> {p.telephone}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-semibold capitalize text-muted-foreground">
                          {p.role}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${p.isActive ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" : "bg-destructive/10 text-destructive"}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${p.isActive ? "bg-emerald-500" : "bg-destructive"}`}
                          />
                          {p.isActive ? "Actif" : "Inactif"}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() =>
                              toggleMutation.mutate({ id: p.id, isActive: !p.isActive })
                            }
                            disabled={toggleMutation.isPending}
                            className={`grid h-8 w-8 place-items-center rounded-lg border transition-colors ${
                              p.isActive
                                ? "border-border bg-card text-primary hover:bg-accent"
                                : "border-border bg-card text-muted-foreground hover:bg-secondary"
                            }`}
                            title={p.isActive ? "Désactiver" : "Activer"}
                          >
                            {p.isActive ? (
                              <ToggleRight className="h-4 w-4" />
                            ) : (
                              <ToggleLeft className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            onClick={() => openEdit(p)}
                            className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                            title="Modifier"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeleteId(p.id)}
                            className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                            title="Supprimer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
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

      <AlertDialog
        open={!!deleteId}
        onOpenChange={(v) => {
          if (!v) setDeleteId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce participant ?</AlertDialogTitle>
            <AlertDialogDescription>Cette action est irréversible.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}
