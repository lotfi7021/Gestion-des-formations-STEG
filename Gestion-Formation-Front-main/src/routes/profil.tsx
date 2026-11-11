import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef } from "react";
import {
  Loader2,
  Calendar,
  ArrowRight,
  Camera,
  Mail,
  Phone,
  ShieldCheck,
  BookOpen,
} from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { PageShell } from "@/components/page-shell";
import { ProfileForm } from "@/components/profile/profile-form";
import { PasswordForm } from "@/components/profile/password-form";
import { useAuth } from "@/contexts/auth-context";
import { API_URL } from "@/lib/api/client";
import { uploadAvatar } from "@/lib/api/auth";
import { getMySessions, type Session } from "@/lib/api/sessions";
import { queryKeys } from "@/lib/api/query-keys";
import { requireAuth } from "@/lib/route-auth";

export const Route = createFileRoute("/profil")({
  beforeLoad: () => {
    requireAuth();
  },
  head: () => ({
    meta: [{ title: "Mon profil — steg_form" }],
  }),
  component: ProfilPage,
});

function ProfilPage() {
  const { user, setUser } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);

  const roleLabel =
    user?.role === "admin"
      ? "Administrateur"
      : user?.role === "formateur"
        ? "Formateur"
        : "Participant";

  const avatarMutation = useMutation({
    mutationFn: (file: File) => uploadAvatar(file),
    onSuccess: (data) => {
      if (user) setUser({ ...user, avatarUrl: data.avatarUrl });
    },
  });

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) avatarMutation.mutate(file);
  };

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="relative overflow-hidden rounded-2xl bg-primary text-white shadow-[var(--shadow-lift)]">
          <div className="paper-grain absolute inset-0" />
          <div className="relative flex flex-col gap-6 p-6 md:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-5">
                <div className="relative">
                  <div className="grid h-24 w-24 place-items-center overflow-hidden rounded-2xl border border-white/25 bg-white/15 font-display text-3xl font-bold backdrop-blur">
                    {user?.avatarUrl ? (
                      <img
                        src={`${API_URL}${user.avatarUrl}`}
                        alt="Avatar"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      user?.username?.[0]?.toUpperCase() || "?"
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="absolute -bottom-1.5 -right-1.5 grid h-9 w-9 place-items-center rounded-xl border border-white/30 bg-white/20 text-white shadow-[var(--shadow-soft)] backdrop-blur transition-colors hover:bg-white/30"
                    disabled={avatarMutation.isPending}
                  >
                    {avatarMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Camera className="h-4 w-4" />
                    )}
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarChange}
                  />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur">
                    <ShieldCheck className="h-3 w-3" /> {roleLabel}
                  </span>
                  <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight md:text-3xl">
                    {user?.prenom || user?.nom
                      ? `${user?.prenom ?? ""} ${user?.nom ?? ""}`.trim()
                      : "Mon profil"}
                  </h1>
                  <p className="mt-1 text-sm text-white/80">@{user?.username}</p>
                </div>
              </div>
              <div className="flex flex-col gap-2 text-sm">
                <span className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-3 py-2 backdrop-blur">
                  <Mail className="h-4 w-4 text-white/80" />
                  {user?.email}
                </span>
                <span className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-3 py-2 backdrop-blur">
                  <Phone className="h-4 w-4 text-white/80" />
                  {user?.telephone || "Téléphone non renseigné"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {user?.role === "participant" ? (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <div className="space-y-8 lg:col-span-7">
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

              <PasswordForm />
            </div>

            <div className="lg:col-span-5">
              <MesFormations />
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            <div className="space-y-8">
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
            </div>
            <PasswordForm />
          </div>
        )}
      </div>
    </PageShell>
  );
}

function MesFormations() {
  const { data: sessions, isLoading } = useQuery({
    queryKey: queryKeys.mySessions(),
    queryFn: () => getMySessions(),
  });

  return (
    <section className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-primary">
            <Calendar className="h-4 w-4" />
          </span>
          <h2 className="font-display text-lg font-bold">Mes formations</h2>
        </div>
        <Link
          to="/mes-formations"
          className="text-xs font-semibold text-primary transition-colors hover:text-primary/80"
        >
          Tout voir
        </Link>
      </div>

      {isLoading ? (
        <div className="mt-6 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : sessions && sessions.length > 0 ? (
        <div className="mt-5 space-y-2.5">
          {sessions.map((s: Session) => {
            const d = new Date(s.dateDebut);
            return (
              <Link
                key={s.id}
                to="/formations/$id"
                params={{ id: s.formation?.id }}
                className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3.5 transition-all hover:border-primary/30 hover:bg-secondary"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                    {s.formation?.titre || "Formation"}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {d.toLocaleDateString("fr-FR", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}{" "}
                    · {s.lieu || "À définir"}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="mt-5 rounded-xl border border-dashed border-border bg-background p-8 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-secondary">
            <BookOpen className="h-6 w-6 text-muted-foreground" />
          </span>
          <p className="mt-3 text-sm text-muted-foreground">
            Vous n'êtes inscrit à aucune formation.
          </p>
          <Link
            to="/catalogue"
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            Parcourir le catalogue <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </section>
  );
}
