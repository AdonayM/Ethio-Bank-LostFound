import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Search, ShieldAlert, ShieldCheck, Home, PlusCircle, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/browse", label: "Browse", icon: Search },
    { href: "/report", label: "Report Item", icon: PlusCircle },
    { href: "/search", label: "Advanced Search", icon: Search },
    { href: "/admin", label: "Admin Dashboard", icon: LayoutDashboard },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col bg-muted/30">
      <header className="sticky top-0 z-50 w-full border-b bg-primary text-primary-foreground shadow-sm">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl tracking-tight hover:opacity-90 transition-opacity">
            <div className="bg-white text-primary p-1.5 rounded-md">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span>EthioBank Lost & Found</span>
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
