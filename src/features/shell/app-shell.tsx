"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Ellipsis, PanelLeft, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tip } from "@/components/ui/tooltip";
import { LogoMark, Wordmark } from "@/components/logo";
import { SessionDock } from "@/features/session/session-dock";
import { cn } from "@/lib/utils";
import { CommandMenu, openCommandMenu } from "./command-menu";
import { isActive, NAV, NAV_FLAT, type NavItem } from "./nav";
import { SyncBadge } from "./sync-badge";
import { tr } from "@/lib/i18n";

const SIDEBAR_KEY = "rebuild:sidebar";
const sidebarListeners = new Set<() => void>();
function useSidebarCollapsed() {
  const collapsed = useSyncExternalStore(
    (l) => (sidebarListeners.add(l), () => sidebarListeners.delete(l)),
    () => localStorage.getItem(SIDEBAR_KEY) === "collapsed",
    () => false,
  );
  const toggle = () => {
    localStorage.setItem(SIDEBAR_KEY, collapsed ? "open" : "collapsed");
    sidebarListeners.forEach((l) => l());
  };
  return [collapsed, toggle] as const;
}

function SidebarLink({ item, collapsed, active }: { item: NavItem; collapsed: boolean; active: boolean }) {
  const link = (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? item.label : undefined}
      className={cn(
        "flex h-8 items-center gap-2.5 rounded-md px-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
        active && "bg-accent font-medium text-foreground",
        collapsed && "w-8 justify-center px-0",
      )}
    >
      <item.icon className="size-4 shrink-0" />
      {!collapsed && item.label}
    </Link>
  );
  return collapsed ? <Tip label={item.label} side="right">{link}</Tip> : link;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [collapsed, toggle] = useSidebarCollapsed();
  const [more, setMore] = useState(false);
  const mobile = [NAV_FLAT[0], NAV_FLAT[3], NAV_FLAT[2], NAV_FLAT[8]];

  return (
    <div className="flex min-h-dvh">
      <a href="#content" className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {tr("Skip to content")}
      </a>

      <aside className={cn("sticky top-0 hidden h-dvh shrink-0 flex-col border-r px-3 py-3 transition-[width] duration-200 md:flex", collapsed ? "w-14" : "w-56")}>
        <div className={cn("mb-3 flex h-8 items-center justify-between", collapsed && "justify-center")}>
          <Link href="/" className={cn("flex items-center gap-2 px-1.5", collapsed && "px-0")} aria-label={tr("RE:BUILD dashboard")}>
            <LogoMark />
            {!collapsed && <Wordmark />}
          </Link>
          {!collapsed && (
            <Button variant="ghost" size="icon-sm" onClick={toggle} aria-label={tr("Collapse sidebar")}><PanelLeft /></Button>
          )}
        </div>
        {collapsed && <Button variant="ghost" size="icon-sm" onClick={toggle} aria-label={tr("Expand sidebar")}><PanelLeft /></Button>}
        <button
          onClick={openCommandMenu}
          aria-label={tr("Search")}
          className={cn("mb-4 flex h-8 items-center gap-2.5 rounded-md border bg-card px-2 text-[13px] text-muted-foreground hover:text-foreground", collapsed && "w-8 justify-center border-0 bg-transparent px-0 hover:bg-accent")}
        >
          <Search className="size-4 shrink-0" />
          {!collapsed && <><span className="flex-1 text-left">{tr("Search")}</span><kbd className="font-sans text-xs">{tr("Ctrl K")}</kbd></>}
        </button>
        <nav aria-label={tr("Main")} className="flex flex-1 flex-col gap-4 overflow-y-auto">
          {NAV.map((group, i) => (
            <div key={i} className="flex flex-col gap-0.5">
              {group.map((item) => <SidebarLink key={item.href} item={item} collapsed={collapsed} active={isActive(item.href, path)} />)}
            </div>
          ))}
        </nav>
        <SyncBadge compact={collapsed} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-background/95 px-4 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] backdrop-blur md:hidden">
          <Link href="/" className="flex items-center gap-2" aria-label={tr("RE:BUILD dashboard")}><LogoMark /><Wordmark /></Link>
          <div className="flex items-center gap-1">
            <SyncBadge compact />
            <Button variant="ghost" size="icon" onClick={openCommandMenu} aria-label={tr("Search")}><Search /></Button>
          </div>
        </header>
        <main id="content" className="flex-1 pb-36 md:pb-20">{children}</main>
      </div>

      <nav aria-label={tr("Main")} className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {mobile.map((item) => {
          const active = isActive(item.href, path);
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={cn("flex h-14 flex-col items-center justify-center gap-1 text-[11px] text-muted-foreground", active && "text-foreground")}>
              <item.icon className="size-5" />
              {item.label === "Dashboard" ? tr("Today") : item.label === "Learning Hub" ? tr("Learn") : item.label}
            </Link>
          );
        })}
        <Sheet open={more} onOpenChange={setMore}>
          <SheetTrigger className="flex h-14 flex-col items-center justify-center gap-1 text-[11px] text-muted-foreground">
            <Ellipsis className="size-5" />
            {tr("More")}
          </SheetTrigger>
          <SheetContent>
            <SheetTitle className="sr-only">{tr("All pages")}</SheetTitle>
            <div className="grid grid-cols-2 gap-1">
              {NAV_FLAT.map((item) => (
                <SheetClose asChild key={item.href}>
                  <Link href={item.href} className={cn("flex h-12 items-center gap-3 rounded-md px-3 text-[15px]", isActive(item.href, path) && "bg-accent font-medium")}>
                    <item.icon className="size-[18px] text-muted-foreground" />
                    {item.label}
                  </Link>
                </SheetClose>
              ))}
            </div>
          </SheetContent>
        </Sheet>
      </nav>

      <SessionDock />
      <CommandMenu />
    </div>
  );
}
