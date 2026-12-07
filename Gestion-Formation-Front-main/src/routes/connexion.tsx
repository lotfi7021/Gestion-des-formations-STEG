import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  ArrowRight,
  Award,
  CalendarDays,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  UserPlus,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/contexts/auth-context";
import { toast } from "sonner";
import { loginSchema, type LoginData } from "@/lib/validations";
import { useDarkMode } from "@/hooks/use-dark-mode";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

export const Route = createFileRoute("/connexion")({
  head: () => ({
    meta: [
      { title: "Connexion — steg_form" },
      {
        name: "description",
        content: "Connectez-vous à votre espace steg_form pour gérer vos formations.",
      },
      { property: "og:title", content: "Connexion — steg_form" },
      { property: "og:description", content: "Accédez à votre tableau de bord formation." },
    ],
  }),
  component: ConnexionPage,
});

function ConnexionPage() {
  const [showPassword, setShowPassword] = useState(false);
  const { dark, toggle } = useDarkMode();
  const { login, isAuthenticated, user } = useAuth();
  const router = useRouter();

  const form = useForm<LoginData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (isAuthenticated && user) {
      router.navigate({
        to:
          user.role === "admin"
            ? "/admin"
            : user.role === "formateur"
              ? "/formateur/dashboard"
              : "/catalogue",
      });
    }
  }, [isAuthenticated, user, router]);

  if (isAuthenticated) return null;

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      await login(values);
      toast.success("Connexion réussie");
    } catch (err) {
      form.setError("root", {
        message: err instanceof Error ? err.message : "Identifiants incorrects",
      });
      toast.error("Erreur de connexion");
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
            to="/inscription"
            className="hidden rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary sm:inline-flex"
          >
            Créer un compte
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

      <main className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 pb-16 pt-2 lg:grid-cols-[1fr_420px] lg:gap-20">
        <section className="hidden lg:block">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            Portail formation · CFP Bizerte
          </span>
          <h1 className="mt-6 max-w-lg font-display text-[2.6rem] font-extrabold leading-[1.08] tracking-tight text-foreground">
            Vos formations, vos habilitations, un seul espace.
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted-foreground">
            Retrouvez vos sessions, feuilles de présence et attestations sécurisées du centre de
            formation STEG de Bizerte.
          </p>

          <ul className="mt-10 max-w-md divide-y divide-border border-y border-border">
            {[
              {
                icon: CalendarDays,
                title: "Planifiez vos sessions",
                desc: "Catalogue officiel CNFCPP et modules métiers haute tension, gaz et énergies.",
              },
              {
                icon: Award,
                title: "Suivez vos habilitations",
                desc: "Recyclages B2V, BC, BR, H2V et attestations téléchargeables instantanément.",
              },
              {
                icon: ShieldCheck,
                title: "Des titres sécurisés",
                desc: "Documents signés et vérifiables par QR code, archivés dans votre espace.",
              },
            ].map((item) => (
              <li key={item.title} className="flex items-start gap-4 py-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/[0.08] text-primary">
                  <item.icon className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">{item.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-8 inline-flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            Accès chiffré · Agrément CNFCPP · ISO 9001:2015
          </p>
        </section>

        <section className="mx-auto w-full max-w-[420px] lg:mx-0">
          <div className="rounded-2xl border border-border bg-card p-7 shadow-[var(--shadow-lift)] sm:p-8">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
              Connexion
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Accédez à votre espace avec votre matricule ou votre e-mail professionnel.
            </p>

            <div className="mt-7">
              <Form {...form}>
                <form onSubmit={handleSubmit} className="space-y-5">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold text-foreground">
                          Matricule ou adresse e-mail
                        </FormLabel>
                        <div className="mt-1.5 flex h-11 items-center gap-2.5 rounded-lg border border-input bg-background px-3.5 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/25">
                          <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <FormControl>
                            <input
                              {...field}
                              type="text"
                              autoComplete="username"
                              placeholder="Ex : 84920 ou kais.zouari@steg.com.tn"
                              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/60"
                            />
                          </FormControl>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold text-foreground">
                          Mot de passe
                        </FormLabel>
                        <div className="mt-1.5 flex h-11 items-center gap-2.5 rounded-lg border border-input bg-background px-3.5 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/25">
                          <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <FormControl>
                            <input
                              {...field}
                              type={showPassword ? "text" : "password"}
                              autoComplete="current-password"
                              placeholder="••••••••••"
                              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/60"
                            />
                          </FormControl>
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
                            aria-label={
                              showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"
                            }
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {form.formState.errors.root && (
                    <p className="rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                      {form.formState.errors.root.message}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-3 text-sm">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-input text-primary accent-primary"
                      />
                      <span className="text-xs text-muted-foreground">Se souvenir de moi</span>
                    </label>
                    <Link
                      to="/"
                      className="text-xs font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      Mot de passe oublié ?
                    </Link>
                  </div>

                  <button
                    type="submit"
                    disabled={form.formState.isSubmitting}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-soft)] transition-colors hover:bg-primary/90 disabled:opacity-60"
                  >
                    {form.formState.isSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <LogIn className="h-4 w-4" />
                    )}
                    {form.formState.isSubmitting ? "Connexion en cours..." : "Se connecter"}
                    {!form.formState.isSubmitting && <ArrowRight className="h-4 w-4" />}
                  </button>
                </form>
              </Form>
            </div>

            <div className="mt-6 flex items-start gap-2.5 rounded-lg bg-secondary/70 px-3.5 py-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Première connexion ? Utilisez votre matricule et le code temporaire transmis par
                votre chef de centre.
              </p>
            </div>
          </div>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            Pas encore de compte ?{" "}
            <Link
              to="/inscription"
              className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
            >
              <UserPlus className="h-3.5 w-3.5" /> Créer un compte
            </Link>
          </p>
          <p className="mt-8 text-center text-[11px] text-muted-foreground">
            Connexion sécurisée ·{" "}
            <Link to="/" className="font-medium text-foreground hover:text-primary">
              Retour au site public
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
