import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTransactions, useSummary } from "@/lib/transactions";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LineChart, Line, ResponsiveContainer,
} from "recharts";
import { TrendingUp, TrendingDown, Wallet, Coins } from "lucide-react";

export const Route = createFileRoute("/_authed/dashboard")({
  component: Dashboard,
});

const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316"];

function Dashboard() {
  const { user } = useAuth();
  const { data: txns = [] } = useTransactions();
  const summary = useSummary(txns);

  const { data: wallet = 0 } = useQuery({
    queryKey: ["wallet-balance", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("wallet_transactions").select("action,amount");
      if (error) throw error;
      return (data ?? []).reduce((s, r) => s + (r.action === "deposit" ? Number(r.amount) : -Number(r.amount)), 0);
    },
  });

  const { data: investedTotal = { sip: 0, gold: 0 } } = useQuery({
    queryKey: ["investments-total", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("investments").select("kind,amount");
      if (error) throw error;
      return (data ?? []).reduce((acc: { sip: number; gold: number }, r) => {
        acc[r.kind as "sip" | "gold"] += Number(r.amount);
        return acc;
      }, { sip: 0, gold: 0 });
    },
  });

  const expensePie = Object.entries(summary.byCat).map(([name, value]) => ({ name, value }));

  // Income & gains prediction (rough): annualize current monthly avg income + assumed returns
  const months = Object.keys(summary.monthly).length || 1;
  const avgMonthlyIncome = summary.income / months;
  const projectedAnnualIncome = avgMonthlyIncome * 12;
  const sipReturn = investedTotal.sip * 0.12;
  const goldReturn = investedTotal.gold * 0.08;
  const walletInterest = Math.max(wallet, 0) * 0.04;
  const incomePie = [
    { name: "Salary / Income", value: Math.round(projectedAnnualIncome) },
    { name: "SIP Returns (est.)", value: Math.round(sipReturn) },
    { name: "Gold Returns (est.)", value: Math.round(goldReturn) },
    { name: "Wallet Interest (est.)", value: Math.round(walletInterest) },
  ].filter((x) => x.value > 0);

  const monthly = Object.entries(summary.monthly).sort(([a], [b]) => a.localeCompare(b)).map(([month, net]) => ({ month, net }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Your complete financial overview.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Total Income" value={summary.income} icon={TrendingUp} color="text-emerald-600" />
        <StatCard label="Total Expense" value={summary.expense} icon={TrendingDown} color="text-red-600" />
        <StatCard label="Wallet" value={wallet} icon={Wallet} color="text-blue-600" />
        <StatCard label="Invested" value={investedTotal.sip + investedTotal.gold} icon={Coins} color="text-amber-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Expense Breakdown</CardTitle></CardHeader>
          <CardContent>
            {expensePie.length === 0 ? <Empty /> : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={expensePie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                    {expensePie.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => `₹${v.toLocaleString()}`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Projected Annual Income & Gains</CardTitle></CardHeader>
          <CardContent>
            {incomePie.length === 0 ? <Empty /> : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={incomePie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                    {incomePie.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => `₹${v.toLocaleString()}`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Income vs Expense</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={[{ name: "Income", v: summary.income }, { name: "Expense", v: summary.expense }]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(v: number) => `₹${v.toLocaleString()}`} />
                <Bar dataKey="v" radius={[4, 4, 0, 0]}>
                  <Cell fill="#10b981" />
                  <Cell fill="#ef4444" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Monthly Net Trend</CardTitle></CardHeader>
          <CardContent>
            {monthly.length === 0 ? <Empty /> : (
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={monthly}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(v: number) => `₹${v.toLocaleString()}`} />
                  <Line type="monotone" dataKey="net" stroke="#3b82f6" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color }: { label: string; value: number; icon: React.ComponentType<{ className?: string }>; color: string }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={`text-xl font-bold ${color}`}>₹{value.toLocaleString()}</p>
          </div>
          <Icon className={`h-5 w-5 ${color}`} />
        </div>
      </CardContent>
    </Card>
  );
}

function Empty() {
  return <p className="text-sm text-muted-foreground text-center py-12">No data yet — add some entries to see insights.</p>;
}
