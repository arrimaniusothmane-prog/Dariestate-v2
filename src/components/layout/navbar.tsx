"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, Globe, LogOut, Plus, User as UserIcon } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import { BrandLogo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserRole } from "@/types";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const { user, logout } = useAuth();
  const { t, locale, setLocale } = useI18n();
  const pathname = usePathname();

  const languages = [
    { code: "fr", short: "FR", label: "Français" },
    { code: "ar", short: "AR", label: "العربية" },
    { code: "en", short: "EN", label: "English" },
  ] as const;

  const onHero =
    pathname === "/" ||
    pathname === "/about" ||
    pathname === "/buy" ||
    pathname === "/sell" ||
    pathname === "/invest" ||
    pathname === "/agent" ||
    pathname === "/construction";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { href: "/invest", label: t("nav.investir") },
    { href: "/construction", label: t("nav.travaux") },
    { href: "/properties", label: t("nav.nosBiens") },
    { href: "/about", label: t("nav.apropos") },
  ];

  const dashboardHref = user?.isMainAdmin
    ? "/admin"
    : user?.role === UserRole.SELLER || user?.role === UserRole.AGENT
    ? "/seller"
    : "/buyer";

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled ? "glass shadow-sm" : "bg-transparent"
      )}
    >
      <nav
        className={cn(
          "mx-auto flex max-w-7xl items-center justify-between px-4 transition-all duration-300 sm:px-6 lg:px-8",
          scrolled ? "h-14" : "h-16",
          onHero && !scrolled && "text-white"
        )}
      >
        <BrandLogo
          tone={onHero && !scrolled ? "onDark" : "brand"}
          size="md"
        />

        {/* Center links */}
        <div className="hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                onHero && !scrolled
                  ? "text-white/85 hover:bg-white/10 hover:text-white"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
                pathname === link.href && "font-semibold text-foreground"
              )}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2">
          {/* Language switcher */}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  aria-label="Changer de langue / Change language"
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors",
                    onHero && !scrolled
                      ? "text-white/85 hover:bg-white/10 hover:text-white"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                />
              }
            >
              <Globe className="size-4" />
              {locale.toUpperCase()}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              {languages.map((language) => (
                <DropdownMenuItem
                  key={language.code}
                  onClick={() => setLocale(language.code)}
                  className="justify-between"
                >
                  <span>{language.label}</span>
                  {locale === language.code && <Check className="size-4" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    className={cn(
                      "flex size-9 items-center justify-center overflow-hidden rounded-full border transition-colors",
                      onHero && !scrolled
                        ? "border-white/30 bg-white/10"
                        : "border-border bg-card"
                    )}
                  />
                }
              >
                {user.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.avatar} alt={user.name} className="size-full object-cover" />
                ) : (
                  <UserIcon className="size-4 text-muted-foreground" />
                )}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="font-normal">
                    <p className="font-medium text-foreground">{user.name}</p>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem render={<Link href={dashboardHref} />}>
                    {t("nav.dashboard")}
                  </DropdownMenuItem>
                  <DropdownMenuItem render={<Link href="/favorites" />}>
                    {t("nav.favoris")}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => logout()} className="text-destructive">
                    <LogOut className="mr-2 size-4" />
                    {t("nav.deconnexion")}
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Link
                href="/login"
                className={cn(
                  "rounded-full px-3 py-2 text-sm font-medium transition-colors sm:px-4",
                  onHero && !scrolled
                    ? "text-white/85 hover:bg-white/10 hover:text-white"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t("nav.connexion")}
              </Link>
              <Link href="/publish" className="hidden sm:block">
                <Button size="sm" className="gap-1.5 rounded-full shadow-sm shadow-gold/20">
                  <Plus className="size-4" />
                  {t("nav.publier")}
                </Button>
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
