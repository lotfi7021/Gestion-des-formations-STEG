import { createFileRoute } from "@tanstack/react-router";
import { Mail, Phone, Pen, ShieldCheck, BadgeCheck } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin-shell";
import { ProfileForm } from "@/components/profile/profile-form";
import { PasswordForm } from "@/components/profile/password-form";
import { useAuth } from "@/contexts/auth-context";
import { saveSignature, getLatestSignature } from "@/lib/api/signatures";
import { queryKeys } from "@/lib/api/query-keys";
import { SignaturePad } from "@/components/signature-pad";

export const Route = createFileRoute("/admin/parametres")({
  component: AdminParametres,
});

function AdminParametres() {
  const { user, setUser } = useAuth();
  const queryClient = useQueryClient();

  const { data: existingSignature } = useQuery({
    queryKey: queryKeys.latestSignature,
    queryFn: getLatestSignature,
  });

  const roleLabel =
    user?.role === "admin"
      ? "Administrateur"
      : user?.role === "formateur"
        ? "Formateur"
        : "Participant";

  const initials = `${user?.prenom?.[0] ?? ""}${user?.nom?.[0] ?? ""}`.toUpperCase();

  return (
    <AdminShell
      title="Paramètres du compte"
      subtitle="Profil administratif, sécurité du mot de passe et signature électronique utilisée sur les documents officiels du CFP Bizerte."
    >
      <div className="space-y-6">
        {user && (
          <section className="relative overflow-hidden rounded-2xl bg-primary text-white shadow-[var(--shadow-lift)]">
            <div className="paper-grain absolute inset-0" />
            <div className="relative flex flex-wrap items-center gap-5 p-6 md:p-8">
              <span className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl border border-white/25 bg-white/15 font-display text-2xl font-extrabold backdrop-blur">
                {initials || "ST"}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-2xl font-extrabold tracking-tight">
                    {user.prenom} {user.nom}
                  </h2>
                  <span className="rounded-full bg-white/20 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur">
                    {roleLabel}
                  </span>
                </div>
                <p className="mt-1 text-sm text-white/80">@{user.username}</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-white/85">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" /> {user.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" /> {user.telephone || "—"}
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-2 text-right">
                <span className="inline-flex items-center gap-1.5 self-end rounded-full bg-emerald-400/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-50">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Compte actif
                </span>
                <span className="inline-flex items-center gap-1.5 self-end rounded-full bg-white/15 px-3 py-1 text-[10px] font-semibold text-white/90">
                  <ShieldCheck className="h-3 w-3" /> Accès {roleLabel.toLowerCase()}
                </span>
                <span className="inline-flex items-center gap-1.5 self-end rounded-full bg-white/15 px-3 py-1 text-[10px] font-semibold text-white/90">
                  <BadgeCheck className="h-3 w-3" /> CFP Bizerte
                </span>
              </div>
            </div>
          </section>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {user && (
            <ProfileForm
              user={user}
              roleLabel={roleLabel}
              onUpdated={(values) =>
                setUser({
                  ...user,
                  username: values.username,
                  nom: values.nom ?? "",
                  prenom: values.prenom ?? "",
                  telephone: values.telephone || undefined,
                })
              }
            />
          )}

          <PasswordForm title="Mot de passe" />
        </div>

        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-soft)]">
          <div className="grid gap-6 p-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-center">
            <div>
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent text-primary">
                  <Pen className="h-5 w-5" />
                </span>
                <h2 className="font-display text-xl font-bold">Signature électronique</h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Votre signature est intégrée automatiquement dans les conventions, contrats,
                certificats et feuilles d'émargement.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold text-muted-foreground">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${existingSignature ? "bg-emerald-500" : "bg-amber-500"}`}
                />
                {existingSignature ? "Signature enregistrée" : "Aucune signature enregistrée"}
              </div>
            </div>
            <div className="rounded-xl border border-dashed border-border bg-secondary/20 p-4">
              <SignaturePad
                onSave={async (imageData, type) => {
                  try {
                    await saveSignature(imageData, type);
                    toast.success("Signature enregistrée");
                    queryClient.invalidateQueries({ queryKey: queryKeys.latestSignature });
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Erreur");
                  }
                }}
                savedSignature={existingSignature?.imageData || null}
                label="Dessinez ou importez votre signature"
              />
            </div>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
