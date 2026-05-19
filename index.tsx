import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import {
  Wallet,
  ArrowRight,
  TrendingUp,
  Receipt,
  PiggyBank,
  ShieldCheck,
  BarChart3,
  CreditCard,
  Landmark,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FinFlow — Track Income, Expenses & Investments" },
      {
        name: "description",
        content:
          "FinFlow helps you track income, expenses, pay bills, and grow your savings with SIP and gold investments — all in one place.",
      },
      {
        property: "og:title",
        content: "FinFlow — Track Income, Expenses & Investments",
      },
      {
        property: "og:description",
        content:
          "All-in-one personal finance management with income tracking, bill payments, and smart savings.",
      },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/dashboard" />;

  return (
    <div className="min-h-screen bg-background">
      {/* Minimal header */}
      <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Wallet className="h-4 w-4" />
            </div>
            <span className="text-lg font-semibold tracking-tight">FinFlow</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login">
              <Button variant="ghost" size="sm">
                Log in
              </Button>
            </Link>
            <Link to="/login">
              <Button size="sm">Get started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden px-6 pt-16 pb-24">
        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-chart-2" />
            Free forever for personal use
          </div>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Your money,{" "}
            <span className="text-primary">simplified.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            Track income and expenses, pay bills via UPI, and grow your savings
            with SIP and gold investments — all in one beautiful dashboard.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link to="/login">
              <Button size="lg" className="gap-2">
                Get started free <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="outline">
                Log in
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Three module features */}
      <section className="border-t bg-muted/30 px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold tracking-tight">
              Everything you need
            </h2>
            <p className="mt-3 text-muted-foreground">
              Three powerful modules to manage every aspect of your finances
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={<TrendingUp className="h-6 w-6 text-chart-2" />}
              title="Income & Expenses"
              description="Track every rupee. Separate search bars for income and expenses with smart category suggestions and visual charts."
            />
            <FeatureCard
              icon={<Receipt className="h-6 w-6 text-chart-1" />}
              title="Bills & Payments"
              description="Manage loans, insurance, EMIs, and utilities. Pay directly via PhonePe, Google Pay, and other UPI apps."
            />
            <FeatureCard
              icon={<PiggyBank className="h-6 w-6 text-chart-3" />}
              title="Savings & Investments"
              description="Build your wallet, start SIPs, and invest in gold. Watch your wealth grow with projected annual gains."
            />
          </div>
        </div>
      </section>

      {/* Stats / trust strip */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 rounded-2xl border bg-card p-8 sm:grid-cols-3">
            <Stat label="Categories tracked" value="Unlimited" />
            <Stat label="Payment methods" value="UPI Ready" />
            <Stat label="Investment options" value="SIP + Gold" />
          </div>
        </div>
      </section>

      {/* Visual preview */}
      <section className="border-t bg-muted/30 px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">
                Visual insights at a glance
              </h2>
              <p className="mt-4 text-muted-foreground">
                See where your money goes with interactive pie charts, income
                vs expense bar charts, and monthly net trend lines. Make smarter
                financial decisions with data that actually makes sense.
              </p>
              <ul className="mt-8 space-y-3">
                <CheckItem icon={<BarChart3 />} text="Expense breakdown pie chart" />
                <CheckItem icon={<CreditCard />} text="Income vs Expense bar chart" />
                <CheckItem icon={<Landmark />} text="Projected annual gains" />
              </ul>
            </div>
            <div className="relative rounded-2xl border bg-card p-6 shadow-sm">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="h-4 w-24 rounded bg-muted" />
                  <div className="h-4 w-12 rounded bg-muted" />
                </div>
                <div className="flex h-40 items-end gap-3 rounded-lg bg-muted/40 p-4">
                  <div className="h-[60%] w-full rounded bg-chart-2/60" />
                  <div className="h-[40%] w-full rounded bg-chart-1/60" />
                  <div className="h-[80%] w-full rounded bg-chart-2/60" />
                  <div className="h-[30%] w-full rounded bg-chart-1/60" />
                  <div className="h-[70%] w-full rounded bg-chart-2/60" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border p-4">
                    <div className="h-3 w-16 rounded bg-muted" />
                    <div className="mt-2 h-6 w-20 rounded bg-chart-2/30" />
                  </div>
                  <div className="rounded-lg border p-4">
                    <div className="h-3 w-16 rounded bg-muted" />
                    <div className="mt-2 h-6 w-20 rounded bg-chart-1/30" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA footer */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-3xl rounded-2xl border bg-primary p-10 text-center text-primary-foreground">
          <h2 className="text-3xl font-bold tracking-tight">
            Ready to take control?
          </h2>
          <p className="mx-auto mt-4 max-w-lg opacity-90">
            Join FinFlow today and start managing your money with clarity and
            confidence.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link to="/login">
              <Button size="lg" variant="secondary" className="gap-2">
                Create free account <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/login">
              <Button
                size="lg"
                variant="outline"
                className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
              >
                Log in
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t px-6 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Wallet className="h-4 w-4" />
            FinFlow
          </div>
          <p className="text-sm text-muted-foreground">
            Built for personal finance management.
          </p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border bg-card p-6 shadow-sm transition hover:shadow-md">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted">
        {icon}
      </div>
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
        {description}
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <div className="text-2xl font-bold tracking-tight">{value}</div>
      <div className="mt-1 text-sm text-muted-foreground">{label}</div>
    </div>
  );
}

function CheckItem({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <li className="flex items-center gap-3 text-sm text-muted-foreground">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-chart-2/15 text-chart-2">
        {icon}
      </span>
      {text}
    </li>
  );
}
