import { Link, useRouter } from "@tanstack/react-router";
import {
  LogOut,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  BadgeCheck,
  Clock,
  CalendarDays,
} from "lucide-react";
import { useAuth } from "../contexts/auth-context";
import { API_URL } from "@/lib/api/client";
import { DarkModeToggle, NotificationBell } from "./shared-components";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

export function SiteHeader() {
  const { isAuthenticated, isLoading, user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.navigate({ to: "/" });
  };

  return (
    <header className="sticky top-0 z-40 bg-background/95 shadow-[0_1px_6px_rgba(15,23,42,0.05)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-6 px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <img
            src="/images/logo.png"
            alt="steg_form Bizerte"
            className="h-9 w-auto object-contain"
          />
          <span className="flex flex-col leading-none">
            <span className="flex items-center gap-1.5">
              <span className="font-display text-[17px] font-bold tracking-tight text-primary">
                steg_form
              </span>
              <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary">
                Bizerte
              </span>
            </span>
            <span className="mt-1 hidden text-[10px] font-medium leading-none text-muted-foreground sm:block">
              Direction de la Formation
            </span>
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-6 lg:flex">
          <HeaderLink to="/" label="Accueil" exact />
          <HeaderLink to="/catalogue" label="Formations" />
          <HeaderLink to="/a-propos" label="À propos" />
          <HeaderLink to="/contact" label="Contact" />
          {!isLoading && isAuthenticated && user?.role === "formateur" && (
            <HeaderLink to="/formateur/dashboard" label="Espace Formateur" />
          )}
          {!isLoading && isAuthenticated && user?.role === "participant" && (
            <HeaderLink to="/mes-formations" label="Mon espace" />
          )}
          {!isLoading && isAuthenticated && user?.role === "admin" && (
            <HeaderLink to="/admin" label="Administration" />
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2.5">
          <DarkModeToggle />
          {!isLoading && isAuthenticated ? (
            <>
              <NotificationBell />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="h-9 w-9 overflow-hidden rounded-full border border-border transition-all hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/30">
                    {user?.avatarUrl ? (
                      <img
                        src={`${API_URL}${user.avatarUrl}`}
                        alt="Avatar"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="grid h-full w-full place-items-center bg-primary text-sm font-semibold text-white">
                        {user?.username?.[0]?.toUpperCase() || "?"}
                      </div>
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {user?.role === "participant" && (
                    <>
                      <DropdownMenuItem asChild>
                        <Link to="/mes-formations" className="flex items-center gap-2">
                          <User className="h-4 w-4" /> Mes formations
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to="/participant/calendrier" className="flex items-center gap-2">
                          <CalendarDays className="h-4 w-4" /> Mon calendrier
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  {user?.role === "formateur" && (
                    <DropdownMenuItem asChild>
                      <Link to="/formateur/calendrier" className="flex items-center gap-2">
                        <CalendarDays className="h-4 w-4" /> Mon calendrier
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem asChild>
                    <Link to="/profil" className="flex items-center gap-2">
                      <User className="h-4 w-4" /> Paramètres
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="flex items-center gap-2 text-destructive"
                  >
                    <LogOut className="h-4 w-4" /> Déconnexion
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <Link
              to="/connexion"
              className="inline-flex flex-col items-center justify-center rounded-xl bg-primary px-5 py-2 text-center leading-tight text-primary-foreground shadow-[var(--shadow-soft)] transition-all duration-300 hover:brightness-105"
            >
              <span className="text-sm font-semibold">Connexion</span>
              <span className="text-[10px] text-primary-foreground/80">Inscription</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

function HeaderLink({ to, label, exact }: { to: string; label: string; exact?: boolean }) {
  return (
    <Link
      to={to}
      activeOptions={{ exact }}
      className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      activeProps={{ className: "text-primary font-semibold" }}
    >
      {label}
    </Link>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-20 w-full bg-card">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-6 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <img src="/images/logo.png" alt="steg_form Bizerte" className="h-9 w-auto" />
            <span className="font-display text-lg font-bold tracking-tight text-primary">
              steg_form
            </span>
          </div>
          <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-muted-foreground">
            Direction de la Formation - Centre Bizerte. Pôle d'excellence dédié au développement des
            compétences techniques, industrielles et managériales de la STEG.
          </p>
          <div className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold text-primary">
            <BadgeCheck className="h-3.5 w-3.5" />
            Centre Accrédité CNFCPP & ISO 9001
          </div>
        </div>
        <FooterCol
          title="Plateforme"
          links={[
            { to: "/", label: "Accueil" },
            { to: "/catalogue", label: "Catalogue des formations" },
            { to: "/participant/calendrier", label: "Calendrier des sessions" },
            { to: "/contact", label: "Contact" },
          ]}
        />
        <div>
          <h4 className="font-display text-sm font-semibold text-foreground">Société STEG</h4>
          <ul className="mt-4 space-y-2.5 text-[13px] text-muted-foreground">
            <li>Direction générale STEG</li>
            <li>Centre de formation Bizerte</li>
            <li>Portail RH interne STEG</li>
            <li>Politique Santé & Sécurité (HSE)</li>
          </ul>
        </div>
        <div>
          <h4 className="font-display text-sm font-semibold text-foreground">Contact & Accès</h4>
          <ul className="mt-4 space-y-2.5 text-[13px] text-muted-foreground">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              Rue de Tunis, 7000 Bizerte - Tunisie
            </li>
            <li>
              <a
                href="tel:+21672431000"
                className="flex items-center gap-2 transition-colors hover:text-primary"
              >
                <Phone className="h-4 w-4 shrink-0 text-primary" />
                +216 72 431 000
              </a>
            </li>
            <li>
              <a
                href="mailto:formation.bizerte@steg.com.tn"
                className="flex items-center gap-2 transition-colors hover:text-primary"
              >
                <Mail className="h-4 w-4 shrink-0 text-primary" />
                formation.bizerte@steg.com.tn
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-primary" />
              Lun - Ven : 07h30 - 15h30
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-2 px-6 py-4 text-[12px] text-muted-foreground sm:flex-row">
          <p>
            © 2025 Société Tunisienne de l'Électricité et du Gaz (STEG) - République Tunisienne.
          </p>
          <div className="flex items-center gap-4">
            <span>Mentions Légales</span>
            <span>Confidentialité</span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" /> Support Technique
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { to: string; label: string }[] }) {
  return (
    <div>
      <h4 className="font-display text-sm font-semibold text-foreground">{title}</h4>
      <ul className="mt-4 space-y-2.5 text-[13px] text-muted-foreground">
        {links.map((l) => (
          <li key={`${l.to}-${l.label}`}>
            <Link to={l.to} className="inline-block transition-colors hover:text-primary">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
