import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { formatCurrency, monthKey, CATEGORY_COLORS } from "@/lib/finance";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { format, parseISO, subMonths, startOfMonth } from "date-fns";
import { Download, Sparkles, FileText } from "lucide-react";
import { toast } from "sonner";

type Txn = { id: string; amount: number; type: "income" | "expense"; category: string; date: string; notes: string | null };

export default function Reports() {
  const { user } = useAuth();
  const [txns, setTxns] = useState<Txn[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase.from("transactions").select("*").eq("user_id", user.id).order("date", { ascending: false })
      .then(({ data }) => setTxns((data as Txn[]) ?? []));
  }, [user]);

  const stats = useMemo(() => {
    const monthsData = Array.from({ length: 6 }).map((_, i) => {
      const d = startOfMonth(subMonths(new Date(), 5 - i));
      const key = monthKey(d).slice(0, 7);
      const inMonth = txns.filter(t => t.date.startsWith(key));
      const income = inMonth.filter(t => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
      const expense = inMonth.filter(t => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
      return { label: format(d, "MMM"), income, expense, savings: income - expense };
    });

    const thisKey = monthKey(new Date()).slice(0, 7);
    const lastKey = monthKey(subMonths(new Date(), 1)).slice(0, 7);
    const thisCats: Record<string, number> = {};
    const lastCats: Record<string, number> = {};
    txns.forEach(t => {
      if (t.type !== "expense") return;
      if (t.date.startsWith(thisKey)) thisCats[t.category] = (thisCats[t.category] ?? 0) + Number(t.amount);
      if (t.date.startsWith(lastKey)) lastCats[t.category] = (lastCats[t.category] ?? 0) + Number(t.amount);
    });

    const insights: string[] = [];
    Object.entries(thisCats).forEach(([cat, val]) => {
      const last = lastCats[cat] ?? 0;
      if (last > 0) {
        const diff = ((val - last) / last) * 100;
        if (Math.abs(diff) >= 20) {
          insights.push(`You spent ${diff > 0 ? "+" : ""}${diff.toFixed(0)}% on ${cat} vs last month.`);
        }
      } else if (val > 50) {
        insights.push(`New spending category this month: ${cat} (${formatCurrency(val)}).`);
      }
    });
    const topCat = Object.entries(thisCats).sort((a, b) => b[1] - a[1])[0];
    if (topCat) insights.unshift(`Top category this month: ${topCat[0]} — ${formatCurrency(topCat[1])}.`);

    return { monthsData, insights: insights.slice(0, 5) };
  }, [txns]);

  const exportCSV = () => {
    if (txns.length === 0) { toast.error("No transactions to export"); return; }
    const header = "Date,Type,Category,Amount,Notes\n";
    const rows = txns.map(t => `${t.date},${t.type},"${t.category}",${t.amount},"${(t.notes ?? "").replace(/"/g, '""')}"`).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `saveup-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click(); URL.revokeObjectURL(url);
    toast.success("CSV exported");
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Reports</h1>
          <p className="text-muted-foreground">Trends, comparisons, and exports.</p>
        </div>
        <Button variant="hero" onClick={exportCSV} className="gap-2"><Download className="h-4 w-4" /> Export CSV</Button>
      </div>

      <div className="glass-card p-6">
        <h3 className="font-semibold mb-4">6-month income vs expenses</h3>
        <div className="h-72">
          <ResponsiveContainer>
            <BarChart data={stats.monthsData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="label" stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <Tooltip contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="income" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
              <Bar dataKey="expense" fill="hsl(var(--destructive))" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">Smart insights</h3>
          </div>
          {stats.insights.length === 0 ? (
            <p className="text-sm text-muted-foreground">Add more transactions to unlock personalized insights.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {stats.insights.map((i, idx) => (
                <li key={idx} className="flex gap-2"><span className="text-primary">→</span> <span>{i}</span></li>
              ))}
            </ul>
          )}
        </div>

        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <FileText className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">Monthly summary</h3>
          </div>
          <div className="space-y-3">
            {stats.monthsData.slice().reverse().slice(0, 3).map(m => (
              <div key={m.label} className="flex items-center justify-between p-3 rounded-xl bg-secondary/40">
                <div className="font-medium">{m.label}</div>
                <div className="text-right">
                  <div className={`text-sm font-semibold ${m.savings >= 0 ? "text-success" : "text-destructive"}`}>
                    {m.savings >= 0 ? "+" : ""}{formatCurrency(m.savings)}
                  </div>
                  <div className="text-xs text-muted-foreground">net</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
