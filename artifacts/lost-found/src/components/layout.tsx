import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Search, ShieldAlert, ShieldCheck, Home, PlusCircle, LayoutDashboard, FileText, User as UserIcon, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const { user, logout, isAdmin, isApproved } = useAuth();

  const navItems = [
    { href: "/", label: "Home", icon: Home, show: true },
    { href: "/browse", label: "Browse", icon: Search, show: true },
    { href: "/report", label: "Report Item", icon: PlusCircle, show: true },
    { href: "/search", label: "Advanced Search", icon: Search, show: true },
    { href: "/my-claims", label: "My Claims", icon: FileText, show: !!user && isApproved },
    { href: "/admin", label: "Admin Dashboard", icon: LayoutDashboard, show: isAdmin },
  ].filter(item => item.show);

  return (
    <div className="min-h-[100dvh] flex flex-col bg-muted/30">
      <header className="sticky top-0 z-50 w-full border-b bg-primary text-primary-foreground shadow-sm">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl tracking-tight hover:opacity-90 transition-opacity">
            <div className="bg-white text-primary p-1.5 rounded-md">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="hidden sm:inline">EthioBank Lost & Found</span>
            <span className="sm:hidden">EthioBank</span>
          </Link>
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
              return (
                <Link key={item.href} href={item.href}>
                  <Button
                    variant={isActive ? "secondary" : "ghost"}
                    className={`gap-2 ${isActive ? "bg-secondary text-secondary-foreground" : "text-primary-foreground hover:bg-primary-foreground/10 hover:text-white"}`}
                    size="sm"
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </Button>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {!user ? (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-white">
                    Login
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="secondary" size="sm" className="bg-secondary text-secondary-foreground hidden sm:flex">
                    Register
                  </Button>
                </Link>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-2 text-sm">
                  <UserIcon className="w-4 h-4 text-primary-foreground/70" />
                  <span className="font-medium">{user.name}</span>
                </div>
                <Button variant="ghost" size="sm" onClick={() => logout()} className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-white gap-2">
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">Logout</span>
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-8">
        {children}
      </main>
      <footer className="border-t bg-white py-8 mt-auto">
        <div className="container mx-auto px-4 text-center text-muted-foreground text-sm flex flex-col items-center gap-2">
          <div className="flex items-center gap-2 font-semibold text-primary">
            <ShieldAlert className="w-4 h-4" />
            <span>EthioBank Internal Systems</span>
          </div>
          <p>Secure Portal for Lost & Found Management</p>
        </div>
      </footer>
    </div>
  );
}