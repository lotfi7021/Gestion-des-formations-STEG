import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  CheckCircle2,
  GraduationCap,
  Loader2,
  Moon,
  ShieldCheck,
  Sun,
  UserPlus,
  UserRound,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { registerSchema, type RegisterData } from "@/lib/validations";
import { useDarkMode } from "@/hooks/use-dark-mode";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/inscription")({
  head: () => ({
    meta: [{ title: "Inscription — steg_form" }],
  }),
  component: InscriptionPage,
});

const roleOptions = [
  { value: "participant", label: "Participant", icon: UserRound },
  { value: "formateur", label: "Formateur", icon: GraduationCap },
] as const;

function InscriptionPage() {
  const [success, setSuccess] = useState(false);
  const { dark, toggle } = useDarkMode();

  const form = useForm<RegisterData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: "participant",
    },
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      await api.post("/auth/register", {
        username: values.username,
        email: values.email,
        password: values.password,
        role: values.role,
      });
      setSuccess(true);
    } catch (err) {
      form.setError("root", {
        message: err instanceof Error ? err.message : "Erreur lors de l'inscription",
      });
    }
  });

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-32 -top-40 h-[30rem] w-[30rem] rounded-full bg-primary/[0.07] blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-56 -right-24 h-[32rem] w-[32rem] rounded-full bg-sky/10 blur-3xl"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <Link to="/" className="flex items-center gap-2.5">
          <img
            src="/images/logo.png"
            alt="steg_form Bizerte"
            className="h-9 w-auto rounded-md bg-white object-contain p-0.5"
          />
          <span className="hidden flex-col leading-none sm:flex">
            <span className="font-display text-base font-bold tracking-tight text-foreground">
              steg_form
            </span>
            <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              CFP Bizerte
            </span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to="/connexion"
            className="hidden rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary sm:inline-flex"
          >
            Se connecter
          </Link>
          <button
            type="button"
            onClick={toggle}
            className="grid h-9 w-9 place-items-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:text-primary"
            aria-label="Basculer le thème"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {success ? (
        <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-6 pb-16 pt-2">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-9 text-center shadow-[var(--shadow-lift)]">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h1 className="mt-6 font-display text-2xl font-extrabold tracking-tight text-foreground">
              Demande envoyée
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Votre inscription est bien enregistrée. Un administrateur du CFP Bizerte validera
              votre compte dans les plus brefs délais.
            </p>
            <div className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <Link
                to="/"
                className="rounded-lg border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
              >
                Accueil
              </Link>
              <Link
                to="/connexion"
                className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Se connecter
              </Link>
            </div>
          </div>
        </main>
      ) : (
        <main className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 pb-16 pt-2 lg:grid-cols-[1fr_460px] lg:gap-16">
          <section className="hidden lg:block">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Portail candidatures · CFP Bizerte
            </span>
            <h1 className="mt-6 max-w-lg font-display text-[2.6rem] font-extrabold leading-[1.08] tracking-tight text-foreground">
              Rejoignez le centre de formation de Bizerte.
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted-foreground">
              Agents STEG, particuliers et partenaires : déposez votre demande et suivez vos
              formations, attestations et habilitations.
            </p>

            <ol className="mt-10 max-w-md space-y-6">
              {[
                {
                  title: "Déposez votre demande",
                  desc: "Renseignez votre identité et choisissez votre profil participant ou formateur.",
                },
                {
                  title: "Validation administrative",
                  desc: "Un administrateur du CFP Bizerte valide votre compte sous 48 h.",
                },
                {
                  title: "Accédez au catalogue",
                  desc: "Inscrivez-vous aux sessions et téléchargez vos attestations sécurisées.",
                },
              ].map((step, index) => (
                <li key={step.title} className="flex items-start gap-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/[0.08] text-xs font-bold text-primary">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{step.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {step.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <p className="mt-10 inline-flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Données protégées · Agrément CNFCPP · ISO 9001:2015
            </p>
          </section>

          <section className="mx-auto w-full max-w-[460px] lg:mx-0">
            <div className="rounded-2xl border border-border bg-card p-7 shadow-[var(--shadow-lift)] sm:p-8">
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
                Créer un compte
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Votre demande sera validée par l'administration du CFP Bizerte.
              </p>

              <div className="mt-7">
                <Form {...form}>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-semibold text-foreground">
                            Nom d'utilisateur
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="ex : jean.dupont"
                              className="h-11 rounded-lg bg-background"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-semibold text-foreground">
                            Adresse e-mail
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder="ex : jean@exemple.tn"
                              className="h-11 rounded-lg bg-background"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-semibold text-foreground">
                              Mot de passe
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                placeholder="6 caractères min."
                                className="h-11 rounded-lg bg-background"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="confirmPassword"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-semibold text-foreground">
                              Confirmation
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                placeholder="Ressaisissez"
                                className="h-11 rounded-lg bg-background"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="role"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-semibold text-foreground">
                            Je m'inscris en tant que
                          </FormLabel>
                          <FormControl>
                            <div className="mt-0.5 grid grid-cols-2 gap-1 rounded-lg border border-border bg-secondary/60 p-1">
                              {roleOptions.map((option) => {
                                const active = field.value === option.value;
                                return (
                                  <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => field.onChange(option.value)}
                                    aria-pressed={active}
                                    className={cn(
                                      "flex h-9 items-center justify-center gap-2 rounded-md text-xs font-semibold transition-all",
                                      active
                                        ? "bg-card text-primary shadow-[var(--shadow-soft)]"
                                        : "text-muted-foreground hover:text-foreground",
                                    )}
                                  >
                                    <option.icon className="h-4 w-4" />
                                    {option.label}
                                  </button>
                                );
                              })}
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {form.formState.errors.root && (
                      <p className="rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                        {form.formState.errors.root.message}
                      </p>
                    )}

                    <Button
                      type="submit"
                      size="lg"
                      className="mt-1 h-11 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
                      disabled={form.formState.isSubmitting}
                    >
                      {form.formState.isSubmitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <UserPlus className="h-4 w-4" />
                      )}
                      {form.formState.isSubmitting ? "Inscription en cours..." : "Créer mon compte"}
                    </Button>
                  </form>
                </Form>
              </div>

              <p className="mt-5 text-center text-xs text-muted-foreground">
                Déjà inscrit ?{" "}
                <Link
                  to="/connexion"
                  className="font-semibold text-primary underline-offset-4 hover:underline"
                >
                  Connectez-vous
                </Link>
              </p>
            </div>

            <p className="mt-8 text-center text-[11px] text-muted-foreground">
              Inscription sécurisée ·{" "}
              <Link to="/" className="font-medium text-foreground hover:text-primary">
                Retour au site public
              </Link>
            </p>
          </section>
        </main>
      )}
    </div>
  );
}
