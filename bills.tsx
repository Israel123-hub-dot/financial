import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Smartphone, Trash2, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/_authed/bills")({
  component: BillsPage,
});

const BILL_TYPES = [
  "Electricity Bill",
  "Water Bill",
  "Gas Bill",
  "Mobile Recharge",
  "DTH / Broadband",
  "Credit Card",
  "Loan EMI",
  "Home Loan",
  "Car EMI",
  "Insurance Premium",
  "Interest Payment",
  "Rent",
  "School / College Fees",
];

const PROVIDERS = ["PhonePe", "Google Pay", "Paytm", "BHIM UPI"] as const;

interface Bill {
  id: string;
  bill_type: string;
  provider: string;
  amount: number;
  due_date: string;
  status: "pending" | "paid";
  upi_id: string | null;
  paid_at: string | null;
}

function BillsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState({
    bill_type: BILL_TYPES[0],
    provider: "PhonePe",
    amount: "",
    due_date: new Date().toISOString().split("T")[0],
    upi_id: "",
  });

  const { data: bills = [], isLoading } = useQuery({
    queryKey: ["bills", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Bill[]> => {
      const { data, error } = await supabase
        .from("bills")
        .select("id,bill_type,provider,amount,due_date,status,upi_id,paid_at")
        .order("due_date", { ascending: true });
      if (error) throw error;
      return (data ?? []).map((b) => ({ ...b, amount: Number(b.amount) }));
    },
  });

  const add = useMutation({
    mutationFn: async () => {
      if (!form.amount) throw new Error("Enter amount");
      const { error } = await supabase.from("bills").insert({
        user_id: user!.id,
        bill_type: form.bill_type,
        provider: form.provider,
        amount: Number(form.amount),
        due_date: form.due_date,
        upi_id: form.upi_id || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Bill added");
      setForm({ ...form, amount: "", upi_id: "" });
      qc.invalidateQueries({ queryKey: ["bills"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const markPaid = useMutation({
    mutationFn: async (b: Bill) => {
      const { error } = await supabase
        .from("bills")
        .update({ status: "paid", paid_at: new Date().toISOString() })
        .eq("id", b.id);
      if (error) throw error;
      // also log as expense
      await supabase.from("transactions").insert({
        user_id: user!.id,
        type: "expense",
        category: b.bill_type,
        amount: b.amount,
        date: new Date().toISOString().split("T")[0],
      });
    },
    onSuccess: () => {
      toast.success("Marked as paid");
      qc.invalidateQueries({ queryKey: ["bills"] });
      qc.invalidateQueries({ queryKey: ["transactions"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("bills").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["bills"] });
    },
  });

  function payNow(b: Bill) {
    const upi = b.upi_id || "merchant@upi";
    const params = new URLSearchParams({
      pa: upi,
      pn: b.bill_type,
      am: String(b.amount),
      cu: "INR",
      tn: `${b.bill_type} via FinFlow`,
    });
    const url = `upi://pay?${params.toString()}`;
    window.location.href = url;
    setTimeout(() => {
      toast.info("If your UPI app didn't open, install PhonePe / Google Pay / Paytm and ensure a valid UPI ID is set.");
    }, 1500);
  }

  const pending = bills.filter((b) => b.status === "pending");
  const paid = bills.filter((b) => b.status === "paid");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Payments & Bills</h1>
        <p className="text-sm text-muted-foreground">Manage EMIs, loans, insurance, and utility bills. Pay directly via UPI apps.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Add Bill / Payment</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-end gap-3">
            <Select value={form.bill_type} onValueChange={(v) => setForm({ ...form, bill_type: v })}>
              <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
              <SelectContent>{BILL_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={form.provider} onValueChange={(v) => setForm({ ...form, provider: v })}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>{PROVIDERS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
            </Select>
            <Input className="w-32" type="number" placeholder="Amount" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            <Input className="w-40" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
            <Input className="w-48" placeholder="UPI ID (e.g. name@okhdfc)" value={form.upi_id} onChange={(e) => setForm({ ...form, upi_id: e.target.value })} />
            <Button onClick={() => add.mutate()} disabled={add.isPending}>
              <Plus className="h-4 w-4 mr-1" /> Add
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Pending ({pending.length})</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
          {!isLoading && pending.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No pending bills.</p>}
          {pending.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3">
              <div className="flex-1 min-w-[180px]">
                <div className="font-medium">{b.bill_type}</div>
                <div className="text-xs text-muted-foreground">Due {b.due_date} • via {b.provider}{b.upi_id ? ` • ${b.upi_id}` : ""}</div>
              </div>
              <div className="font-semibold">₹{b.amount.toLocaleString()}</div>
              <Button size="sm" onClick={() => payNow(b)}>
                <Smartphone className="h-4 w-4 mr-1" /> Pay Now
              </Button>
              <Button size="sm" variant="outline" onClick={() => markPaid.mutate(b)}>
                <CheckCircle2 className="h-4 w-4 mr-1" /> Mark Paid
              </Button>
              <Button size="icon" variant="ghost" onClick={() => del.mutate(b.id)}>
                <Trash2 className="h-4 w-4 text-red-600" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Paid History ({paid.length})</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {paid.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">Nothing paid yet.</p>}
          {paid.map((b) => (
            <div key={b.id} className="flex items-center gap-3 rounded-lg border bg-muted/30 p-3">
              <div className="flex-1">
                <div className="font-medium">{b.bill_type}</div>
                <div className="text-xs text-muted-foreground">Paid {b.paid_at?.substring(0, 10)} • {b.provider}</div>
              </div>
              <Badge variant="secondary">₹{b.amount.toLocaleString()}</Badge>
              <Button size="icon" variant="ghost" onClick={() => del.mutate(b.id)}>
                <Trash2 className="h-4 w-4 text-red-600" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
