import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Pencil, Trash2, Check, X } from "lucide-react";

export interface Txn {
  id: string;
  type: "income" | "expense";
  category: string;
  amount: number;
  date: string;
}

export function useTransactions() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["transactions", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Txn[]> => {
      const { data, error } = await supabase
        .from("transactions")
        .select("id,type,category,amount,date")
        .order("date", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((r) => ({ ...r, amount: Number(r.amount) }));
    },
  });
}

export function TransactionRow({ t, suggestions }: { t: Txn; suggestions: string[] }) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(t);

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("transactions")
        .update({
          type: draft.type,
          category: draft.category,
          amount: draft.amount,
          date: draft.date,
        })
        .eq("id", t.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Updated");
      setEditing(false);
      qc.invalidateQueries({ queryKey: ["transactions"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("transactions").delete().eq("id", t.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["transactions"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (editing) {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 p-3">
        <Select value={draft.type} onValueChange={(v) => setDraft({ ...draft, type: v as "income" | "expense" })}>
          <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="income">Income</SelectItem>
            <SelectItem value="expense">Expense</SelectItem>
          </SelectContent>
        </Select>
        <Input className="w-36" list={`cats-${t.id}`} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} />
        <datalist id={`cats-${t.id}`}>{suggestions.map((c) => <option key={c} value={c} />)}</datalist>
        <Input className="w-28" type="number" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: Number(e.target.value) })} />
        <Input className="w-36" type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
        <div className="ml-auto flex gap-1">
          <Button size="icon" variant="ghost" onClick={() => save.mutate()} disabled={save.isPending}>
            <Check className="h-4 w-4 text-emerald-600" />
          </Button>
          <Button size="icon" variant="ghost" onClick={() => { setEditing(false); setDraft(t); }}>
            <X className="h-4 w-4 text-red-600" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between rounded-lg border bg-card p-3 hover:bg-accent/50">
      <div className="flex flex-col gap-0.5 text-sm">
        <span className="text-muted-foreground text-xs">{t.date}</span>
        <span className="font-medium">
          {t.category} —{" "}
          <span className={t.type === "income" ? "text-emerald-600" : "text-red-600"}>
            ₹{t.amount.toLocaleString()}
          </span>
        </span>
      </div>
      <div className="flex gap-1">
        <Button size="icon" variant="ghost" onClick={() => setEditing(true)}>
          <Pencil className="h-4 w-4" />
        </Button>
        <Button size="icon" variant="ghost" onClick={() => del.mutate()} disabled={del.isPending}>
          <Trash2 className="h-4 w-4 text-red-600" />
        </Button>
      </div>
    </div>
  );
}

export function useSummary(txns: Txn[]) {
  return useMemo(() => {
    let income = 0, expense = 0;
    const byCat: Record<string, number> = {};
    const monthly: Record<string, number> = {};
    for (const t of txns) {
      const m = t.date.substring(0, 7);
      if (t.type === "income") {
        income += t.amount;
        monthly[m] = (monthly[m] || 0) + t.amount;
      } else {
        expense += t.amount;
        byCat[t.category] = (byCat[t.category] || 0) + t.amount;
        monthly[m] = (monthly[m] || 0) - t.amount;
      }
    }
    return { income, expense, balance: income - expense, byCat, monthly };
  }, [txns]);
}
