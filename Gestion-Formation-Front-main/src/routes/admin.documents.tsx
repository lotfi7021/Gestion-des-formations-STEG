import { createFileRoute } from "@tanstack/react-router";
import {
  Award,
  FileSignature,
  FileText,
  Download,
  Loader2,
  FileCheck,
  UserCheck,
  Building2,
  Search,
  ShieldCheck,
  Clock3,
  type LucideIcon,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin-shell";
import { SignatureModal } from "@/components/signature-modal";
import { queryKeys } from "@/lib/api/query-keys";
import {
  getAllDocumentsSignes,
  getAllSignatures,
  verifySignature,
  deleteSignature,
  generateConvention,
  generateContratFormateur,
  downloadDocumentSigne,
  type DocumentSigne,
  type Signature,
} from "@/lib/api/signatures";
import { getSessions, type Session } from "@/lib/api/sessions";
import { getFormateurs } from "@/lib/api/formateurs";
import { getParticipants } from "@/lib/api/users";
import type { UserRef } from "@/lib/api/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/admin/documents")({
  component: AdminDocuments,
});

const typeLabels: Record<string, string> = {
  convention_formation: "Convention",
  contrat_formateur: "Contrat",
  certificat: "Certificat",
};

const typeIcons: Record<string, LucideIcon> = {
  convention_formation: FileCheck,
  contrat_formateur: Building2,
  certificat: Award,
};

const typeTints: Record<string, string> = {
  convention_formation: "bg-accent text-primary",
  contrat_formateur: "bg-sky/15 text-sky",
  certificat: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
};

type DocTypeFilter = "all" | "convention_formation" | "contrat_formateur" | "certificat";

function AdminDocuments() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"documents" | "signatures">("documents");
  const [docSearch, setDocSearch] = useState("");
  const [docType, setDocType] = useState<DocTypeFilter>("all");
  const [genDialog, setGenDialog] = useState<string | null>(null);
  const [genType, setGenType] = useState<"convention" | "contrat" | null>(null);
  const [selectedSession, setSelectedSession] = useState("");
  const [selectedParticipant, setSelectedParticipant] = useState("");
  const [selectedFormateur, setSelectedFormateur] = useState("");

  const { data: documents, isLoading: docsLoading } = useQuery({
    queryKey: queryKeys.documentsSignes,
    queryFn: getAllDocumentsSignes,
  });

  const { data: signatures, isLoading: sigsLoading } = useQuery({
    queryKey: queryKeys.signatures,
    queryFn: getAllSignatures,
  });

  const { data: sessions } = useQuery({
    queryKey: queryKeys.sessions,
    queryFn: () => getSessions(),
  });

  const { data: participants } = useQuery({
    queryKey: queryKeys.participants,
    queryFn: getParticipants,
  });

  const { data: formateurs } = useQuery({
    queryKey: queryKeys.formateurs,
    queryFn: () => getFormateurs(),
  });

  const verifyMutation = useMutation({
    mutationFn: (id: string) => verifySignature(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.signatures });
      toast.success("Signature vérifiée");
    },
    onError: (err: Error) => toast.error(err.message || "Erreur"),
  });

  const deleteSigMutation = useMutation({
    mutationFn: (id: string) => deleteSignature(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.signatures });
      toast.success("Signature supprimée");
    },
    onError: (err: Error) => toast.error(err.message || "Erreur"),
  });

  const genMutation = useMutation({
    mutationFn: async ({
      gType,
      sId,
      pId,
      fId,
    }: {
      gType: "convention" | "contrat";
      sId: string;
      pId?: string;
      fId?: string;
    }) => {
      if (gType === "convention" && !pId) throw new Error("Participant requis");
      if (gType === "contrat" && !fId) throw new Error("Formateur requis");
      if (gType === "convention") return generateConvention(sId, pId!);
      if (gType === "contrat") return generateContratFormateur(sId, fId!);
      throw new Error("Type invalide");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.documentsSignes });
      toast.success("Document généré avec succès");
      setGenDialog(null);
      resetGenForm();
    },
    onError: (err: Error) => toast.error(err.message || "Erreur"),
  });

  const resetGenForm = () => {
    setSelectedSession("");
    setSelectedParticipant("");
    setSelectedFormateur("");
  };

  const docCount = documents?.length || 0;
  const sigCount = signatures?.filter((s) => s.isVerified).length || 0;
  const pendingCount = signatures?.filter((s) => !s.isVerified).length || 0;
  const verificationRate =
    sigCount + pendingCount > 0
      ? `${Math.round((sigCount / (sigCount + pendingCount)) * 100)}%`
      : "—";

  const filteredDocuments = (documents ?? []).filter(
    (d) =>
      (docType === "all" || d.type === docType) &&
      (docSearch === "" ||
        `${d.titre} ${typeLabels[d.type] || d.type} ${d.session?.formation?.titre ?? ""}`
          .toLowerCase()
          .includes(docSearch.toLowerCase())),
  );

  const typeFilters: { key: DocTypeFilter; label: string; count: number }[] = [
    { key: "all", label: "Tous", count: docCount },
    {
      key: "convention_formation",
      label: "Conventions",
      count: documents?.filter((d) => d.type === "convention_formation").length ?? 0,
    },
    {
      key: "contrat_formateur",
      label: "Contrats",
      count: documents?.filter((d) => d.type === "contrat_formateur").length ?? 0,
    },
    {
      key: "certificat",
      label: "Certificats",
      count: documents?.filter((d) => d.type === "certificat").length ?? 0,
    },
  ];

  const filteredSignatures = (signatures ?? []).filter((sig) =>
    docSearch === ""
      ? true
      : `${sig.user?.prenom ?? ""} ${sig.user?.nom ?? ""} ${sig.user?.email ?? ""}`
          .toLowerCase()
          .includes(docSearch.toLowerCase()),
  );

  return (
    <AdminShell
      title="Documents & signatures électroniques"
      subtitle="Coffre numérique du CFP Bizerte : conventions, contrats formateurs, feuilles d'émargement et certificats archivés avec signature vérifiée."
      actions={
        <div className="flex gap-2">
          <SignatureModal
            onSigned={() => queryClient.invalidateQueries({ queryKey: queryKeys.signatures })}
          />
          <Dialog
            open={!!genDialog}
            onOpenChange={(o) => {
              if (!o) {
                setGenDialog(null);
                setGenType(null);
                resetGenForm();
              }
            }}
          >
            <DialogTrigger asChild>
              <Button
                variant="brand"
                onClick={() => setGenDialog("gen")}
                className="gap-2 rounded-xl"
              >
                <FileText className="h-4 w-4" /> Générer un document
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[480px]">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 font-display text-lg font-bold">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-primary">
                    <FileText className="h-4 w-4" />
                  </span>
                  Générer un document signé
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Type de document</Label>
                  <Select
                    value={genType || ""}
                    onValueChange={(v) => {
                      setGenType(v as "convention" | "contrat");
                      resetGenForm();
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choisir un type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="convention">Convention de formation</SelectItem>
                      <SelectItem value="contrat">Contrat formateur</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {genType && (
                  <div className="space-y-2">
                    <Label>Session</Label>
                    <Select value={selectedSession} onValueChange={setSelectedSession}>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner une session" />
                      </SelectTrigger>
                      <SelectContent>
                        {sessions?.map((s: Session) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.formation?.titre || "Formation"} —{" "}
                            {new Date(s.dateDebut).toLocaleDateString("fr-FR")}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {genType === "convention" && (
                  <div className="space-y-2">
                    <Label>Participant</Label>
                    <Select value={selectedParticipant} onValueChange={setSelectedParticipant}>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner un participant" />
                      </SelectTrigger>
                      <SelectContent>
                        {participants?.map((p: UserRef) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.prenom} {p.nom} — {p.email}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {genType === "contrat" && (
                  <div className="space-y-2">
                    <Label>Formateur</Label>
                    <Select value={selectedFormateur} onValueChange={setSelectedFormateur}>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner un formateur" />
                      </SelectTrigger>
                      <SelectContent>
                        {formateurs?.map((f: UserRef) => (
                          <SelectItem key={f.id} value={f.id}>
                            {f.prenom} {f.nom} — {f.email}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <Button
                  onClick={() =>
                    genMutation.mutate({
                      gType: genType!,
                      sId: selectedSession,
                      pId: genType === "convention" ? selectedParticipant : undefined,
                      fId: genType === "contrat" ? selectedFormateur : undefined,
                    })
                  }
                  disabled={
                    genMutation.isPending ||
                    !selectedSession ||
                    (genType === "convention" && !selectedParticipant) ||
                    (genType === "contrat" && !selectedFormateur)
                  }
                  variant="brand"
                  className="w-full gap-2"
                >
                  {genMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  Générer le document
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Documents signés",
            value: docCount,
            hint: "Archivés dans le coffre numérique",
            icon: Award,
            tint: "bg-accent text-primary",
          },
          {
            label: "Signatures vérifiées",
            value: sigCount,
            hint: "Validées par l'administration",
            icon: ShieldCheck,
            tint: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
          },
          {
            label: "En attente",
            value: pendingCount,
            hint: "Signatures à contrôler",
            icon: Clock3,
            tint: "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
          },
          {
            label: "Taux de vérification",
            value: verificationRate,
            hint: "Signatures contrôlées",
            icon: FileSignature,
            tint: "bg-secondary text-muted-foreground",
          },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {k.label}
                </p>
                <p className="mt-2 font-display text-[30px] font-extrabold leading-none tabular-nums text-foreground">
                  {k.value}
                </p>
              </div>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${k.tint}`}>
                <k.icon className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-3 border-t border-border pt-2.5 text-[11px] text-muted-foreground">
              {k.hint}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-soft)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="inline-flex gap-1 rounded-xl bg-secondary/70 p-1">
            <button
              onClick={() => setTab("documents")}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${tab === "documents" ? "bg-card text-foreground shadow-[var(--shadow-soft)]" : "text-muted-foreground hover:text-foreground"}`}
            >
              Documents signés
            </button>
            <button
              onClick={() => setTab("signatures")}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${tab === "signatures" ? "bg-card text-foreground shadow-[var(--shadow-soft)]" : "text-muted-foreground hover:text-foreground"}`}
            >
              Signatures
              {pendingCount > 0 && (
                <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                  {pendingCount}
                </span>
              )}
            </button>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={docSearch}
              onChange={(e) => setDocSearch(e.target.value)}
              placeholder={
                tab === "documents" ? "Rechercher un document…" : "Rechercher un signataire…"
              }
              className="h-9 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-xs outline-none transition-shadow focus:border-sky focus:ring-[3px] focus:ring-sky/25"
            />
          </div>
        </div>

        {tab === "documents" && (
          <>
            <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
              {typeFilters.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setDocType(f.key)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    docType === f.key
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-primary"
                  }`}
                >
                  {f.label}
                  <span className="ml-1.5 opacity-60">{f.count}</span>
                </button>
              ))}
            </div>

            {!docsLoading && filteredDocuments.length > 0 && (
              <div className="grid grid-cols-[minmax(0,1fr)_120px_110px_170px_90px] items-center gap-4 border-b border-border bg-secondary/60 px-5 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground max-lg:hidden">
                <span>Document</span>
                <span>Type</span>
                <span>Date</span>
                <span>Signataires</span>
                <span className="text-right">Actions</span>
              </div>
            )}

            {docsLoading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : filteredDocuments.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-16 text-sm text-muted-foreground">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-secondary">
                  <FileText className="h-7 w-7 text-muted-foreground" />
                </span>
                <p className="font-display text-sm font-semibold text-foreground">
                  {docCount === 0 ? "Aucun document signé pour le moment" : "Aucun résultat"}
                </p>
                <p className="text-xs">
                  {docCount === 0
                    ? "Générez une convention, un contrat ou une feuille d'émargement"
                    : "Ajustez la recherche ou le filtre de type."}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {filteredDocuments.map((doc: DocumentSigne) => {
                  const Icon = typeIcons[doc.type] || FileText;
                  const label = typeLabels[doc.type] || doc.type;
                  const tint = typeTints[doc.type] || "bg-accent text-primary";
                  const signers = [
                    { key: "admin", label: "Admin", ok: doc.isSignedByAdmin },
                    { key: "participant", label: "Participant", ok: doc.isSignedByParticipant },
                    { key: "formateur", label: "Formateur", ok: doc.isSignedByFormateur },
                  ].filter((s) => s.ok);
                  return (
                    <li
                      key={doc.id}
                      className="grid grid-cols-1 items-center gap-3 px-5 py-3.5 text-sm transition-colors hover:bg-secondary/30 lg:grid-cols-[minmax(0,1fr)_120px_110px_170px_90px] lg:gap-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tint}`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">{doc.titre}</p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {doc.session?.formation?.titre
                              ? doc.session.formation.titre
                              : "Document administratif"}
                            {doc.fileSize ? ` · ${doc.fileSize}` : ""}
                          </p>
                        </div>
                      </div>
                      <div>
                        <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                          {label}
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {new Date(doc.createdAt).toLocaleDateString("fr-FR")}
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        {signers.length === 0 ? (
                          <span className="text-[10px] text-muted-foreground/70">Non signé</span>
                        ) : (
                          signers.map((s) => (
                            <span
                              key={s.key}
                              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                            >
                              <span className="h-1 w-1 rounded-full bg-emerald-500" />
                              {s.label}
                            </span>
                          ))
                        )}
                      </div>
                      <div className="flex items-center justify-end">
                        <button
                          onClick={() => downloadDocumentSigne(doc.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                          title="Télécharger"
                        >
                          <Download className="h-3.5 w-3.5" />
                          PDF
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}

        {tab === "signatures" && (
          <>
            {!sigsLoading && filteredSignatures.length > 0 && (
              <div className="grid grid-cols-[96px_minmax(0,1fr)_120px_130px] items-center gap-4 border-b border-border bg-secondary/60 px-5 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground max-md:hidden">
                <span>Aperçu</span>
                <span>Utilisateur</span>
                <span>Statut</span>
                <span className="text-right">Actions</span>
              </div>
            )}

            {sigsLoading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : filteredSignatures.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-16 text-sm text-muted-foreground">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-secondary">
                  <FileSignature className="h-7 w-7 text-muted-foreground" />
                </span>
                <p className="font-display text-sm font-semibold text-foreground">
                  {signatures?.length ? "Aucun résultat" : "Aucune signature enregistrée"}
                </p>
                <p className="text-xs">
                  {signatures?.length
                    ? "Ajustez la recherche."
                    : "Les utilisateurs peuvent signer depuis leur profil"}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {filteredSignatures.map((sig: Signature) => (
                  <li
                    key={sig.id}
                    className="grid grid-cols-1 items-center gap-3 px-5 py-3.5 text-sm transition-colors hover:bg-secondary/30 md:grid-cols-[96px_minmax(0,1fr)_120px_130px] md:gap-4"
                  >
                    <div className="h-11 w-24 overflow-hidden rounded-xl border border-border bg-white p-1">
                      <img
                        src={sig.imageData}
                        alt="Signature"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-[10px] font-bold text-white">
                        {sig.user?.prenom?.[0]}
                        {sig.user?.nom?.[0]}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">
                          {sig.user ? `${sig.user.prenom} ${sig.user.nom}` : "Utilisateur"}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {sig.user?.email || ""}
                          {sig.verifiedAt
                            ? ` · vérifiée le ${new Date(sig.verifiedAt).toLocaleDateString("fr-FR")}`
                            : ""}
                        </p>
                      </div>
                    </div>
                    <div>
                      {sig.isVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                          <span className="h-1 w-1 rounded-full bg-emerald-500" /> Vérifiée
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                          <span className="h-1 w-1 rounded-full bg-amber-500" /> En attente
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-end gap-1.5">
                      {!sig.isVerified && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => verifyMutation.mutate(sig.id)}
                          disabled={verifyMutation.isPending}
                          className="h-8 gap-1 rounded-lg text-xs"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          Vérifier
                        </Button>
                      )}
                      <button
                        onClick={() => {
                          if (confirm("Supprimer cette signature ?"))
                            deleteSigMutation.mutate(sig.id);
                        }}
                        className="rounded-lg p-1.5 text-destructive transition-colors hover:bg-destructive/10"
                        title="Supprimer"
                      >
                        <svg
                          className="h-4 w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                          />
                        </svg>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </AdminShell>
  );
}
