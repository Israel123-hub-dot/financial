import { createFileRoute, Outlet, Link, Navigate, useRouter } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Wallet, LayoutDashboard, ArrowLeftRight, Receipt, PiggyBank, LogOut } from "lucide-react";

export const Route = createFileRoute("/_authed")({
  component: AuthedLayout,
});

function AuthedLayout() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Loading…</div>;
  if (!user) return <Navigate to="/login" />;

  const navItems = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/transactions", label: "Income & Expenses", icon: ArrowLeftRight },
    { to: "/bills", label: "Payments & Bills", icon: Receipt },
    { to: "/savings", label: "Savings", icon: PiggyBank },
  ] as const;

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-card sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-4">
          <Link to="/dashboard" className="flex items-center gap-2 font-bold">
            <Wallet className="h-5 w-5 text-primary" /> FinFlow
          </Link>
          <nav className="hidden md:flex items-center gap-1 ml-4">
            {navItems.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className="px-3 py-1.5 rounded-md text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
                activeProps={{ className: "px-3 py-1.5 rounded-md text-sm bg-accent text-foreground font-medium" }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden sm:inline text-xs text-muted-foreground">{user.email}</span>
            <Button variant="ghost" size="sm" onClick={async () => { await signOut(); router.navigate({ to: "/login" }); }}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <nav className="md:hidden border-t flex overflow-x-auto px-2">
          {navItems.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="px-3 py-2 text-xs whitespace-nowrap text-muted-foreground"
              activeProps={{ className: "px-3 py-2 text-xs whitespace-nowrap text-foreground font-medium border-b-2 border-primary" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="max-w-7xl mx-auto p-4 md:p-6">
        <Outlet />
      </main>
    </div>
  );
}
