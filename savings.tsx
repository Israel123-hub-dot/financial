import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Plus, Trash2, Wallet as WalletIcon, TrendingUp, Coins } from "lucide-react";

export const Route = createFileRoute("/_authed/savings")({
  component: SavingsPage,
});

interface WalletTxn { id: string; action: "deposit" | "withdraw"; amount: number; note: string | null; date: string; }
interface Investment { id: string; kind: "sip" | "gold"; name: string; amount: number; units: number | null; rate: number | null; date: string; }

function SavingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Savings & Investments</h1>
        <p className="text-sm text-muted-foreground">Wallet, SIP, and Gold — all in one place.</p>
      </div>
      <Tabs defaultValue="wallet">
        <TabsList>
          <TabsTrigger value="wallet"><WalletIcon className="h-4 w-4 mr-1" />Wallet</TabsTrigger>
          <TabsTrigger value="sip"><TrendingUp className="h-4 w-4 mr-1" />SIP</TabsTrigger>
          <TabsTrigger value="gold"><Coins className="h-4 w-4 mr-1" />Gold</TabsTrigger>
        </TabsList>
        <TabsContent value="wallet" className="mt-4"><WalletPanel /></TabsContent>
        <TabsContent value="sip" className="mt-4"><InvestmentPanel kind="sip" /></TabsContent>
        <TabsContent value="gold" className="mt-4"><InvestmentPanel kind="gold" /></TabsContent>
      </Tabs>
    </div>
  );
}

function WalletPanel() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState({ action: "deposit" as "deposit" | "withdraw", amount: "", note: "", date: new Date().toISOString().split("T")[0] });

  const { data: items = [] } = useQuery({
    queryKey: ["wallet", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<WalletTxn[]> => {
      const { data, error } = await supabase.from("wallet_transactions").select("id,action,amount,note,date").order("date", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((r) => ({ ...r, amount: Number(r.amount) }));
    },
  });

  const balance = useMemo(() => items.reduce((s, w) => s + (w.action === "deposit" ? w.amount : -w.amount), 0), [items]);

  const add = useMutation({
    mutationFn: async () => {
      if (!form.amount) throw new Error("Enter amount");
      const { error } = await supabase.from("wallet_transactions").insert({
        user_id: user!.id,
        action: form.action,
        amount: Number(form.amount),
        note: form.note || null,
        date: form.date,
      });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Saved"); setForm({ ...form, amount: "", note: "" }); qc.invalidateQueries({ queryKey: ["wallet"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("wallet_transactions").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["wallet"] }),
  });

  return (
    <div className="space-y-4">
      <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground">Wallet Balance</p>
          <p className="text-4xl font-bold text-primary">₹{balance.toLocaleString()}</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Add Movement</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-end gap-3">
            <Select value={form.action} onValueChange={(v) => setForm({ ...form, action: v as "deposit" | "withdraw" })}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="deposit">Deposit</SelectItem>
                <SelectItem value="withdraw">Withdraw</SelectItem>
              </SelectContent>
            </Select>
            <Input className="w-32" type="number" placeholder="Amount" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            <Input className="w-48" placeholder="Note (optional)" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            <Input className="w-40" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            <Button onClick={() => add.mutate()} disabled={add.isPending}><Plus className="h-4 w-4 mr-1" />Save</Button>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>History</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {items.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No movements yet.</p>}
          {items.map((w) => (
            <div key={w.id} className="flex items-center gap-3 rounded-lg border bg-card p-3">
              <div className="flex-1">
                <div className="font-medium capitalize">{w.action} {w.note && <span className="text-xs text-muted-foreground ml-1">• {w.note}</span>}</div>
                <div className="text-xs text-muted-foreground">{w.date}</div>
              </div>
              <span className={`font-semibold ${w.action === "deposit" ? "text-emerald-600" : "text-red-600"}`}>
                {w.action === "deposit" ? "+" : "−"}₹{w.amount.toLocaleString()}
              </span>
              <Button size="icon" variant="ghost" onClick={() => del.mutate(w.id)}><Trash2 className="h-4 w-4 text-red-600" /></Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function InvestmentPanel({ kind }: { kind: "sip" | "gold" }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const isGold = kind === "gold";

  const [form, setForm] = useState({
    name: "",
    amount: "",
    units: "",
    rate: "",
    date: new Date().toISOString().split("T")[0],
  });

  const { data: items = [] } = useQuery({
    queryKey: ["investments", kind, user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Investment[]> => {
      const { data, error } = await supabase.from("investments").select("id,kind,name,amount,units,rate,date").eq("kind", kind).order("date", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((r) => ({ ...r, amount: Number(r.amount), units: r.units != null ? Number(r.units) : null, rate: r.rate != null ? Number(r.rate) : null }));
    },
  });

  const totalInvested = items.reduce((s, i) => s + i.amount, 0);
  const totalUnits = items.reduce((s, i) => s + (i.units ?? 0), 0);

  const add = useMutation({
    mutationFn: async () => {
      if (!form.name || !form.amount) throw new Error("Fill name and amount");
      const { error } = await supabase.from("investments").insert({
        user_id: user!.id,
        kind,
        name: form.name,
        amount: Number(form.amount),
        units: form.units ? Number(form.units) : null,
        rate: form.rate ? Number(form.rate) : null,
        date: form.date,
      });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Saved"); setForm({ name: "", amount: "", units: "", rate: "", date: new Date().toISOString().split("T")[0] }); qc.invalidateQueries({ queryKey: ["investments"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("investments").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["investments"] }),
  });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card><CardContent className="pt-6"><p className="text-sm text-muted-foreground">Total Invested</p><p className="text-2xl font-bold">₹{totalInvested.toLocaleString()}</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-sm text-muted-foreground">{isGold ? "Total Grams" : "Total Units"}</p><p className="text-2xl font-bold">{totalUnits.toFixed(isGold ? 3 : 4)}</p></CardContent></Card>
      </div>
      <Card>
        <CardHeader><CardTitle>Add {isGold ? "Gold Purchase" : "SIP Entry"}</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-end gap-3">
            <Input className="w-44" placeholder={isGold ? "Source (e.g. SGB, Jeweller)" : "Fund name"} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input className="w-32" type="number" placeholder="Amount ₹" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            <Input className="w-32" type="number" step="0.0001" placeholder={isGold ? "Grams" : "Units"} value={form.units} onChange={(e) => setForm({ ...form, units: e.target.value })} />
            <Input className="w-32" type="number" step="0.01" placeholder={isGold ? "₹/gram" : "NAV"} value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} />
            <Input className="w-40" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            <Button onClick={() => add.mutate()} disabled={add.isPending}><Plus className="h-4 w-4 mr-1" />Add</Button>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>History</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {items.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No entries yet.</p>}
          {items.map((i) => (
            <div key={i.id} className="flex items-center gap-3 rounded-lg border bg-card p-3">
              <div className="flex-1">
                <div className="font-medium">{i.name}</div>
                <div className="text-xs text-muted-foreground">
                  {i.date}{i.units != null && ` • ${i.units} ${isGold ? "g" : "units"}`}{i.rate != null && ` @ ₹${i.rate}`}
                </div>
              </div>
              <span className="font-semibold">₹{i.amount.toLocaleString()}</span>
              <Button size="icon" variant="ghost" onClick={() => del.mutate(i.id)}><Trash2 className="h-4 w-4 text-red-600" /></Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
