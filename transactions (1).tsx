import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Search, Plus } from "lucide-react";
import { useTransactions, TransactionRow, type Txn } from "@/lib/transactions";

export const Route = createFileRoute("/_authed/transactions")({
  component: TransactionsPage,
});

function TransactionsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: txns = [], isLoading } = useTransactions();

  const [form, setForm] = useState({
    type: "income" as "income" | "expense",
    category: "",
    amount: "",
    date: new Date().toISOString().split("T")[0],
  });
  const [incomeSearch, setIncomeSearch] = useState("");
  const [expenseSearch, setExpenseSearch] = useState("");

  const add = useMutation({
    mutationFn: async () => {
      if (!form.category || !form.amount) throw new Error("Fill all fields");
      const { error } = await supabase.from("transactions").insert({
        user_id: user!.id,
        type: form.type,
        category: form.category,
        amount: Number(form.amount),
        date: form.date,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Added");
      setForm({ ...form, category: "", amount: "" });
      qc.invalidateQueries({ queryKey: ["transactions"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const incomeCats = Array.from(new Set(txns.filter((t) => t.type === "income").map((t) => t.category)));
  const expenseCats = Array.from(new Set(txns.filter((t) => t.type === "expense").map((t) => t.category)));

  const filteredIncome = txns.filter((t) => t.type === "income" && t.category.toLowerCase().includes(incomeSearch.toLowerCase()));
  const filteredExpense = txns.filter((t) => t.type === "expense" && t.category.toLowerCase().includes(expenseSearch.toLowerCase()));

  const totalInc = filteredIncome.reduce((s, t) => s + t.amount, 0);
  const totalExp = filteredExpense.reduce((s, t) => s + t.amount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Income & Expenses</h1>
        <p className="text-sm text-muted-foreground">Track every rupee in and out.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Add Transaction</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-end gap-3">
            <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as "income" | "expense" })}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="income">Income</SelectItem>
                <SelectItem value="expense">Expense</SelectItem>
              </SelectContent>
            </Select>
            <Input
              className="w-44"
              list={form.type === "income" ? "all-income-cats" : "all-expense-cats"}
              placeholder="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
            <datalist id="all-income-cats">
              {["Salary", "Freelance", "Interest", "Rent", "Dividend", ...incomeCats].map((c) => <option key={c} value={c} />)}
            </datalist>
            <datalist id="all-expense-cats">
              {["Food", "Travel", "Shopping", "Rent", "Utilities", "Entertainment", "Healthcare", "Education", ...expenseCats].map((c) => <option key={c} value={c} />)}
            </datalist>
            <Input className="w-32" type="number" placeholder="Amount" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            <Input className="w-40" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            <Button onClick={() => add.mutate()} disabled={add.isPending}>
              <Plus className="h-4 w-4 mr-1" /> Add
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ListCard
          title="Income"
          color="text-emerald-700"
          total={totalInc}
          search={incomeSearch}
          setSearch={setIncomeSearch}
          suggestions={incomeCats}
          items={filteredIncome}
          loading={isLoading}
        />
        <ListCard
          title="Expenses"
          color="text-red-700"
          total={totalExp}
          search={expenseSearch}
          setSearch={setExpenseSearch}
          suggestions={expenseCats}
          items={filteredExpense}
          loading={isLoading}
        />
      </div>
    </div>
  );
}

function ListCard({
  title, color, total, search, setSearch, suggestions, items, loading,
}: {
  title: string;
  color: string;
  total: number;
  search: string;
  setSearch: (s: string) => void;
  suggestions: string[];
  items: Txn[];
  loading: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className={color}>{title}</CardTitle>
        <span className="text-sm font-semibold">₹{total.toLocaleString()}</span>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder={`Search ${title.toLowerCase()}...`}
            list={`search-${title}`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <datalist id={`search-${title}`}>{suggestions.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
        <div className="space-y-2 max-h-[28rem] overflow-y-auto pr-1">
          {loading && <p className="text-sm text-muted-foreground text-center py-4">Loading…</p>}
          {!loading && items.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No entries yet.</p>}
          {items.map((t) => <TransactionRow key={t.id} t={t} suggestions={suggestions} />)}
        </div>
      </CardContent>
    </Card>
  );
}
