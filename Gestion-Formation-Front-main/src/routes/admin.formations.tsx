import { createFileRoute } from "@tanstack/react-router";
import {
  Plus,
  Loader2,
  Pencil,
  Trash2,
  Upload,
  FileText,
  Download,
  Image as ImageIcon,
  Eye,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Tags,
  CalendarDays,
  Wallet,
  Search,
  Clock3,
  GraduationCap,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin-shell";
import {
  getFormations,
  createFormation,
  updateFormation,
  deleteFormation,
  uploadFormationSupport,
  uploadFormationImage,
  type Formation,
  type PaginatedFormations,
} from "@/lib/api/formations";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { API_URL } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { getErrorMessage } from "@/lib/api/errors";
import { formationSchema, type FormationData } from "@/lib/validations";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

export const Route = createFileRoute("/admin/formations")({
  component: AdminFormations,
});

const emptyForm: {
  titre: string;
  description: string;
  categorie: string;
  type: "catalogue" | "intra" | "inter";
  tarif: number;
  dureeEnJours: number;
  programme: string;
  imageUrl?: string;
} = {
  titre: "",
  description: "",
  categorie: "",
  type: "catalogue",
  tarif: 0,
  dureeEnJours: 1,
  programme: "",
};

function AdminFormations() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const form = useForm<FormationData>({
    resolver: zodResolver(formationSchema),
    defaultValues: emptyForm,
  });
  const [supports, setSupports] = useState<{ nom: string; url: string; type: string }[]>([]);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [pendingImage, setPendingImage] = useState<File | null>(null);
  const [pendingSupports, setPendingSupports] = useState<File[]>([]);
  const [detailFormation, setDetailFormation] = useState<Formation | null>(null);
  const [search, setSearch] = useState("");
  const [categorieFilter, setCategorieFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [limit] = useState(10);

  const { data: allFormations, isLoading } = useQuery({
    queryKey: queryKeys.formationsAll,
    queryFn: () => getFormations({ all: true }),
  });
  const filtered = (allFormations || []).filter((f) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !search ||
      f.titre.toLowerCase().includes(q) ||
      (f.description || "").toLowerCase().includes(q) ||
      (f.categorie || "").toLowerCase().includes(q);
    const matchesCategorie =
      categorieFilter === "all" || (f.categorie || "").trim() === categorieFilter;
    return matchesSearch && matchesCategorie;
  });
  const totalPages = Math.ceil(filtered.length / limit) || 1;
  const total = filtered.length;
  const formations = filtered.slice((page - 1) * limit, page * limit);
  const catalogue = allFormations || [];
  const categories = Array.from(
    new Set(catalogue.map((f) => (f.categorie || "").trim()).filter((c) => c.length > 0)),
  );
  const sessionsTotal = catalogue.reduce((sum, f) => sum + (f.sessions?.length || 0), 0);
  const tarifMoyen = catalogue.length
    ? Math.round(catalogue.reduce((sum, f) => sum + (Number(f.tarif) || 0), 0) / catalogue.length)
    : 0;

  const saveMutation = useMutation({
    mutationFn: async () => {
      const values = form.getValues();
      if (editingId) return updateFormation(editingId, values);
      const created = await createFormation(values);
      if (pendingImage) await uploadFormationImage(created.id, pendingImage);
      for (const file of pendingSupports) await uploadFormationSupport(created.id, file);
      return created;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.formations });
      setPendingImage(null);
      setPendingSupports([]);
      if (editingId) {
        setOpen(false);
        resetForm();
        toast.success("Formation modifiée");
      } else {
        setEditingId(data.id);
        form.reset({
          titre: data.titre,
          description: data.description || "",
          categorie: data.categorie || "",
          type: data.type,
          tarif: data.tarif || 0,
          dureeEnJours: data.dureeEnJours || 1,
          programme: data.programme || "",
          imageUrl: data.imageUrl,
        });
        setImagePreview(data.imageUrl ? `${API_URL}${data.imageUrl}` : null);
        setSupports(data.supportsFormation || []);
        toast.success("Formation créée");
      }
    },
    onError: (err: Error) => {
      toast.error(getErrorMessage(err, "Erreur lors de l'enregistrement"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteFormation(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.formations });
      setDeleteId(null);
      toast.success("Formation supprimée");
      if (formations.length === 1 && page > 1) {
        setPage(page - 1);
      }
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.formations });
      setDeleteId(null);
    },
  });

  const uploadMutation = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) => uploadFormationSupport(id, file),
    onSuccess: (data) => {
      setSupports(data.supportsFormation || []);
      toast.success("Fichier ajouté");
    },
    onError: () => toast.error("Erreur lors de l'upload"),
  });

  const imageUploadMutation = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) => uploadFormationImage(id, file),
    onSuccess: (data) => {
      if (data.imageUrl) {
        setImagePreview(`${API_URL}${data.imageUrl}`);
        form.setValue("imageUrl", data.imageUrl);
      }
      toast.success("Image mise à jour");
    },
    onError: () => toast.error("Erreur lors de l'upload de l'image"),
  });

  const resetForm = () => {
    setEditingId(null);
    form.reset(emptyForm);
    setSupports([]);
    setImagePreview(null);
    setPendingImage(null);
    setPendingSupports([]);
  };

  const openCreate = () => {
    resetForm();
    setOpen(true);
  };

  const openEdit = (f: Formation) => {
    setEditingId(f.id);
    form.reset({
      titre: f.titre,
      description: f.description || "",
      categorie: f.categorie || "",
      type: f.type,
      tarif: Number(f.tarif) || 0,
      dureeEnJours: Number(f.dureeEnJours) || 1,
      programme: f.programme || "",
      imageUrl: f.imageUrl,
    });
    setSupports(f.supportsFormation || []);
    setImagePreview(f.imageUrl ? `${API_URL}${f.imageUrl}` : null);
    setPendingImage(null);
    setPendingSupports([]);
    setOpen(true);
  };

  return (
    <AdminShell
      title="Gestion du catalogue des formations"
      subtitle="Structurez l'offre pédagogique du CFP Bizerte : programmes, filières, volumes horaires et tarifs homologués."
      actions={
        <>
          <Dialog
            open={open}
            onOpenChange={(v) => {
              setOpen(v);
              if (!v) resetForm();
            }}
          >
            <DialogTrigger asChild>
              <Button size="sm" variant="brand" onClick={openCreate}>
                <Plus className="h-4 w-4" /> Nouvelle formation
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl">
              <DialogHeader className="pb-2">
                <DialogTitle className="font-display text-lg font-bold">
                  {editingId ? "Modifier la formation" : "Nouvelle formation"}
                </DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(() => saveMutation.mutate())}
                  className="min-w-0 space-y-2.5 overflow-y-auto max-h-[70vh] pr-1"
                >
                  <FormField
                    control={form.control}
                    name="titre"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Titre</FormLabel>
                        <FormControl>
                          <Input
                            className="h-8"
                            placeholder="ex : Cybersécurité Fondamentaux"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Description</FormLabel>
                        <FormControl>
                          <Textarea
                            className="min-h-[56px]"
                            rows={2}
                            placeholder="Décrivez le contenu et les objectifs de la formation..."
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <FormField
                      control={form.control}
                      name="categorie"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Catégorie</FormLabel>
                          <FormControl>
                            <Input
                              className="h-8"
                              placeholder="ex : Sécurité, Management"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Type</FormLabel>
                          <Select value={field.value} onValueChange={field.onChange}>
                            <FormControl>
                              <SelectTrigger className="h-8">
                                <SelectValue placeholder="Sélectionner un type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="catalogue">Catalogue</SelectItem>
                              <SelectItem value="intra">Intra</SelectItem>
                              <SelectItem value="inter">Inter</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <FormField
                      control={form.control}
                      name="tarif"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Tarif (DT)</FormLabel>
                          <FormControl>
                            <Input
                              className="h-8"
                              type="number"
                              placeholder="ex : 1500"
                              min={0}
                              value={field.value ?? ""}
                              onChange={(e) =>
                                field.onChange(
                                  e.target.value === "" ? undefined : Number(e.target.value),
                                )
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="dureeEnJours"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Durée (jours)</FormLabel>
                          <FormControl>
                            <Input
                              className="h-8"
                              type="number"
                              placeholder="ex : 3"
                              min={1}
                              max={365}
                              value={field.value ?? ""}
                              onChange={(e) =>
                                field.onChange(
                                  e.target.value === "" ? undefined : Number(e.target.value),
                                )
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="programme"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Programme</FormLabel>
                        <FormControl>
                          <Textarea
                            className="min-h-[56px]"
                            rows={2}
                            placeholder="Modules, chapitres, compétences visées..."
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="min-w-0 space-y-3">
                    <div className="space-y-2 rounded-lg border border-dashed border-muted-foreground/30 bg-muted/20 p-3">
                      <div className="flex items-center gap-2">
                        <ImageIcon className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span className="text-xs font-medium">Image de la formation</span>
                      </div>
                      {imagePreview && (
                        <div className="overflow-hidden rounded-md border border-border">
                          <img
                            src={imagePreview}
                            alt="Aperçu"
                            className="aspect-video max-h-32 w-full object-cover"
                          />
                        </div>
                      )}
                      <label className="flex cursor-pointer flex-col items-center gap-1 rounded-md border-2 border-dashed border-muted-foreground/20 bg-background px-3 py-2 transition-colors hover:border-primary/50 hover:bg-primary/5">
                        <Upload className="h-4 w-4 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">
                          {imageUploadMutation.isPending
                            ? "Upload en cours..."
                            : !editingId && pendingImage
                              ? `${pendingImage.name} (en attente)`
                              : imagePreview
                                ? "Changer l'image"
                                : "Cliquez pour ajouter une image"}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          disabled={imageUploadMutation.isPending}
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              if (editingId) {
                                imageUploadMutation.mutate({ id: editingId, file });
                              } else {
                                setPendingImage(file);
                                setImagePreview(URL.createObjectURL(file));
                              }
                              e.target.value = "";
                            }
                          }}
                        />
                      </label>
                    </div>
                    <div className="space-y-2 rounded-lg border border-dashed border-muted-foreground/30 bg-muted/20 p-3">
                      <div className="flex items-center gap-2">
                        <FileText className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span className="text-xs font-medium">Supports PDF</span>
                      </div>
                      <label className="flex cursor-pointer flex-col items-center gap-1 rounded-md border-2 border-dashed border-muted-foreground/20 bg-background px-3 py-2 transition-colors hover:border-primary/50 hover:bg-primary/5">
                        <Upload className="h-4 w-4 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">
                          {uploadMutation.isPending
                            ? "Upload en cours..."
                            : !editingId && pendingSupports.length > 0
                              ? `${pendingSupports.length} fichier(s) en attente`
                              : "Cliquez pour ajouter un PDF"}
                        </span>
                        <input
                          type="file"
                          accept=".pdf"
                          disabled={uploadMutation.isPending}
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              if (editingId) {
                                uploadMutation.mutate({ id: editingId, file });
                              } else {
                                setPendingSupports([...pendingSupports, file]);
                              }
                              e.target.value = "";
                            }
                          }}
                        />
                      </label>
                      {(supports.length > 0 || (!editingId && pendingSupports.length > 0)) && (
                        <ul className="min-w-0 space-y-1">
                          {supports.map((s, i) => (
                            <li
                              key={i}
                              className="flex min-w-0 items-center gap-2 rounded-md border bg-background px-2.5 py-1.5 text-xs"
                            >
                              <FileText className="h-3.5 w-3.5 shrink-0 text-primary" />
                              <span className="min-w-0 flex-1 truncate" title={s.nom}>
                                {s.nom}
                              </span>
                              <a
                                href={`${API_URL}${s.url}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="shrink-0 rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                              >
                                <Download className="h-3.5 w-3.5" />
                              </a>
                            </li>
                          ))}
                          {!editingId &&
                            pendingSupports.map((f, i) => (
                              <li
                                key={`pending-${i}`}
                                className="flex min-w-0 items-center gap-2 rounded-md border border-dashed bg-background px-2.5 py-1.5 text-xs text-muted-foreground"
                              >
                                <FileText className="h-3.5 w-3.5 shrink-0 text-primary/50" />
                                <span className="min-w-0 flex-1 truncate" title={f.name}>
                                  {f.name}
                                </span>
                                <span className="shrink-0 text-[10px]">en attente</span>
                              </li>
                            ))}
                        </ul>
                      )}
                    </div>
                  </div>
                  <Button
                    type="submit"
                    variant="brand"
                    className="h-9 w-full text-xs"
                    disabled={saveMutation.isPending}
                  >
                    {saveMutation.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : null}
                    {editingId ? "Enregistrer les modifications" : "Créer la formation"}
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
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Total formations",
                value: catalogue.length,
                hint: "Modules actifs et archivés",
                icon: BookOpen,
                tint: "bg-primary/10 text-primary",
              },
              {
                label: "Filières actives",
                value: categories.length,
                hint: "Domaines pédagogiques couverts",
                icon: Tags,
                tint: "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
              },
              {
                label: "Sessions planifiées",
                value: sessionsTotal,
                hint: "Toutes formations confondues",
                icon: CalendarDays,
                tint: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
              },
              {
                label: "Tarif moyen",
                value: `${tarifMoyen.toLocaleString()} DT`,
                hint: "Prix catalogue HT",
                icon: Wallet,
                tint: "bg-sky/15 text-secondary",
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

          {/* Barre de filtres */}
          <div className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-soft)]">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[240px] flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Rechercher une formation, une catégorie…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-secondary/40 pl-9 pr-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-sky focus:bg-card focus:ring-[3px] focus:ring-sky/25"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1 rounded-xl bg-secondary/60 p-1">
                <button
                  onClick={() => setCategorieFilter("all")}
                  className={
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors " +
                    (categorieFilter === "all"
                      ? "bg-card text-foreground shadow-[var(--shadow-soft)]"
                      : "text-muted-foreground hover:text-foreground")
                  }
                >
                  Toutes
                  <span className="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-primary">
                    {catalogue.length}
                  </span>
                </button>
                {categories.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCategorieFilter(c)}
                    className={
                      "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors " +
                      (categorieFilter === c
                        ? "bg-card text-foreground shadow-[var(--shadow-soft)]"
                        : "text-muted-foreground hover:text-foreground")
                    }
                  >
                    {c}
                    <span className="rounded-full bg-card/70 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-muted-foreground">
                      {catalogue.filter((f) => (f.categorie || "").trim() === c).length}
                    </span>
                  </button>
                ))}
              </div>
              <span className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <GraduationCap className="h-3.5 w-3.5 text-primary" />
                {total} formation{total > 1 ? "s" : ""}
              </span>
            </div>
          </div>
          <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-soft)]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-sm">
                <thead className="bg-secondary/60 text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-semibold" colSpan={2}>
                      Module de formation
                    </th>
                    <th className="px-4 py-3 font-semibold">Filière</th>
                    <th className="px-4 py-3 font-semibold">Format</th>
                    <th className="px-4 py-3 font-semibold">Volume</th>
                    <th className="px-4 py-3 font-semibold">Tarif HT</th>
                    <th className="px-4 py-3 font-semibold">Sessions</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {formations?.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-4 py-14 text-center">
                        <p className="font-display text-sm font-semibold text-foreground">
                          Aucune formation trouvée
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Ajustez la recherche ou la catégorie sélectionnée.
                        </p>
                      </td>
                    </tr>
                  )}
                  {filtered?.map((f: Formation) => (
                    <tr
                      key={f.id}
                      className="border-t border-border transition-colors hover:bg-secondary/40"
                    >
                      <td className="py-3 pl-4 pr-2">
                        <div className="h-11 w-11 overflow-hidden rounded-xl bg-primary/10">
                          {f.imageUrl ? (
                            <img
                              src={`${API_URL}${f.imageUrl}`}
                              alt={f.titre}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center font-display text-sm font-bold text-primary/40">
                              {f.titre[0]}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="max-w-[280px] py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <p className="truncate font-semibold text-foreground">{f.titre}</p>
                          <span className="shrink-0 rounded bg-secondary px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-muted-foreground">
                            F-{f.id.slice(0, 5)}
                          </span>
                        </div>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {f.description || "Aucune description"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {f.categorie ? (
                          <span className="inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            {f.categorie}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
                          {f.type}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-semibold text-foreground">
                          {f.dureeEnJours ? `${f.dureeEnJours} j` : "—"}
                        </p>
                        {f.dureeEnHeures ? (
                          <p className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                            <Clock3 className="h-3 w-3" /> {f.dureeEnHeures} h
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-semibold tabular-nums text-foreground">
                          {f.tarif != null ? `${Number(f.tarif).toLocaleString()} DT` : "—"}
                        </p>
                        <p className="text-[10px] text-muted-foreground">HT</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky/10 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-secondary">
                          <CalendarDays className="h-3 w-3" />
                          {f.sessions?.length || 0}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setDetailFormation(f)}
                            className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                            title="Voir la fiche pédagogique"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => openEdit(f)}
                            className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                            title="Modifier"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeleteId(f.id)}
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
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-border bg-secondary/30 px-4 py-3">
                <div className="text-xs text-muted-foreground">
                  Page {page} sur {totalPages} — {total} formation{total > 1 ? "s" : ""}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="h-8 gap-1 rounded-lg"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Précédent
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="h-8 gap-1 rounded-lg"
                  >
                    Suivant
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      <Sheet
        open={!!detailFormation}
        onOpenChange={(v) => {
          if (!v) setDetailFormation(null);
        }}
      >
        <SheetContent className="w-full overflow-y-auto p-0 [&>button]:rounded-full [&>button]:bg-white/20 [&>button]:p-1.5 [&>button]:text-white [&>button]:opacity-100 sm:max-w-[480px]">
          {detailFormation && (
            <div className="flex min-h-full flex-col">
              <div className="relative h-40 shrink-0 overflow-hidden bg-primary">
                {detailFormation.imageUrl && (
                  <img
                    src={`${API_URL}${detailFormation.imageUrl}`}
                    alt={detailFormation.titre}
                    className="h-full w-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <div className="flex flex-wrap gap-1.5">
                    {detailFormation.categorie && (
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
                        {detailFormation.categorie}
                      </span>
                    )}
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur">
                      {detailFormation.type}
                    </span>
                  </div>
                  <SheetTitle className="mt-2 font-display text-xl font-bold text-white">
                    {detailFormation.titre}
                  </SheetTitle>
                </div>
              </div>

              <div className="flex-1 space-y-5 p-5">
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl border border-border bg-secondary/40 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Durée
                    </p>
                    <p className="mt-1 font-display text-lg font-extrabold tabular-nums text-foreground">
                      {detailFormation.dureeEnJours || "—"}
                      <span className="ml-0.5 text-xs font-semibold text-muted-foreground">j</span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-secondary/40 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Heures
                    </p>
                    <p className="mt-1 font-display text-lg font-extrabold tabular-nums text-foreground">
                      {detailFormation.dureeEnHeures || "—"}
                      <span className="ml-0.5 text-xs font-semibold text-muted-foreground">h</span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-secondary/40 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Sessions
                    </p>
                    <p className="mt-1 font-display text-lg font-extrabold tabular-nums text-foreground">
                      {detailFormation.sessions?.length || 0}
                    </p>
                  </div>
                </div>

                {detailFormation.tarif != null && (
                  <div className="flex items-center justify-between rounded-xl bg-primary px-4 py-3 text-primary-foreground">
                    <span className="text-xs font-semibold uppercase tracking-wider opacity-80">
                      Tarif catalogue HT
                    </span>
                    <span className="font-display text-lg font-extrabold tabular-nums">
                      {Number(detailFormation.tarif).toLocaleString()} TND
                    </span>
                  </div>
                )}

                {detailFormation.description && (
                  <div>
                    <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Description
                    </p>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                      {detailFormation.description}
                    </p>
                  </div>
                )}
                {detailFormation.objectifs && (
                  <div>
                    <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Objectifs
                    </p>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                      {detailFormation.objectifs}
                    </p>
                  </div>
                )}
                {detailFormation.prerequis && (
                  <div>
                    <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Prérequis
                    </p>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                      {detailFormation.prerequis}
                    </p>
                  </div>
                )}
                {detailFormation.programme && (
                  <div>
                    <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Programme
                    </p>
                    <div className="rounded-xl border border-border bg-secondary/30 p-3">
                      <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                        {detailFormation.programme}
                      </p>
                    </div>
                  </div>
                )}
                {detailFormation.supportsFormation &&
                  detailFormation.supportsFormation.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Supports PDF
                      </p>
                      <div className="space-y-1.5">
                        {detailFormation.supportsFormation.map((s, i) => (
                          <div
                            key={i}
                            className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs"
                          >
                            <FileText className="h-3.5 w-3.5 shrink-0 text-primary" />
                            <span className="min-w-0 flex-1 truncate">{s.nom}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog
        open={!!deleteId}
        onOpenChange={(v) => {
          if (!v) setDeleteId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cette formation ?</AlertDialogTitle>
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
