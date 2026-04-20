import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { formatCurrency, monthKey, CATEGORY_COLORS } from "@/lib/finance";
import { ArrowDownRight, ArrowUpRight, TrendingDown, TrendingUp, PlusCircle, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import { format, parseISO, subMonths, startOfMonth } from "date-fns";

type Txn = {
  id: string; amount: number; type: "income" | "expense";
  category: string; date: string; notes: string | null;
};

export default function Dashboard() {
  const { user } = useAuth();
  const [txns, setTxns] = useState<Txn[] | null>(null);
  const [profileName, setProfileName] = useState<string>("");

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: t }, { data: p }] = await Promise.all([
        supabase.from("transactions").select("*").eq("user_id", user.id).order("date", { ascending: false }),
        supabase.from("profiles").select("display_name").eq("user_id", user.id).maybeSingle(),
      ]);
      setTxns((t as Txn[]) ?? []);
      setProfileName(p?.display_name ?? "");
    })();
  }, [user]);

  const stats = useMemo(() => {
    const list = txns ?? [];
    const thisMonth = monthKey(new Date());
    const lastMonth = monthKey(subMonths(new Date(), 1));
    let income = 0, expense = 0, lastExpense = 0;
    const byCat: Record<string, number> = {};
    const byMonth: Record<string, { income: number; expense: number }> = {};
    list.forEach((t) => {
      const m = monthKey(t.date);
      byMonth[m] = byMonth[m] ?? { income: 0, expense: 0 };
      const amt = Number(t.amount);
      if (t.type === "income") {
        income += t.date.startsWith(thisMonth.slice(0, 7)) ? amt : 0;
        byMonth[m].income += amt;
      } else {
        if (m === thisMonth) { expense += amt; byCat[t.category] = (byCat[t.category] ?? 0) + amt; }
        if (m === lastMonth) lastExpense += amt;
        byMonth[m].expense += amt;
      }
    });
    const totalIncomeAll = list.filter(t => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
    const totalExpenseAll = list.filter(t => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
    const balance = totalIncomeAll - totalExpenseAll;
    const trendPct = lastExpense > 0 ? ((expense - lastExpense) / lastExpense) * 100 : 0;

    // Last 6 months series
    const months = Array.from({ length: 6 }).map((_, i) => {
      const d = startOfMonth(subMonths(new Date(), 5 - i));
      const key = monthKey(d);
      return {
        label: format(d, "MMM"),
        income: byMonth[key]?.income ?? 0,
        expense: byMonth[key]?.expense ?? 0,
      };
    });

    const pie = Object.entries(byCat).map(([name, value]) => ({ name, value }));

    return { income, expense, balance, trendPct, months, pie };
  }, [txns]);

  if (!txns) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <div className="grid md:grid-cols-2 gap-6">
          <Skeleton className="h-64" /><Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  const recent = txns.slice(0, 6);

  return (
    <div className="space-y-8 animate-fade-in">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-muted-foreground text-sm">{format(new Date(), "EEEE, MMM d")}</p>
          <h1 className="font-display text-3xl md:text-4xl font-bold">Hi {profileName || "there"} 👋</h1>
        </div>
        <Link to="/app/add"><Button variant="hero" className="gap-2"><PlusCircle className="h-4 w-4" /> Add transaction</Button></Link>
      </header>

      {/* Balance hero card */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-primary opacity-10" />
        <div className="relative flex flex-wrap justify-between gap-6">
          <div>
            <div className="text-sm text-muted-foreground">Total balance</div>
            <div className="font-display text-4xl md:text-5xl font-bold mt-1">{formatCurrency(stats.balance)}</div>
            {stats.trendPct !== 0 && (
              <div className={`mt-3 inline-flex items-center gap-1 text-sm ${stats.trendPct > 0 ? "text-warning" : "text-success"}`}>
                {stats.trendPct > 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                {Math.abs(stats.trendPct).toFixed(0)}% vs last month on expenses
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4 min-w-[260px]">
            <div className="glass rounded-xl p-4">
              <div className="flex items-center gap-2 text-success text-xs"><ArrowUpRight className="h-4 w-4" /> Income</div>
              <div className="text-xl font-semibold mt-1">{formatCurrency(stats.income)}</div>
              <div className="text-xs text-muted-foreground">This month</div>
            </div>
            <div className="glass rounded-xl p-4">
              <div className="flex items-center gap-2 text-destructive text-xs"><ArrowDownRight className="h-4 w-4" /> Expenses</div>
              <div className="text-xl font-semibold mt-1">{formatCurrency(stats.expense)}</div>
              <div className="text-xs text-muted-foreground">This month</div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Charts */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="glass-card p-6 lg:col-span-2">
          <h3 className="font-semibold mb-4">Last 6 months</h3>
          <div className="h-64">
            <ResponsiveContainer>
              <AreaChart data={stats.months}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--destructive))" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="hsl(var(--destructive))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="label" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 12 }} />
                <Area type="monotone" dataKey="income" stroke="hsl(var(--primary))" fill="url(#g1)" strokeWidth={2} />
                <Area type="monotone" dataKey="expense" stroke="hsl(var(--destructive))" fill="url(#g2)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-6">
          <h3 className="font-semibold mb-4">Categories</h3>
          {stats.pie.length === 0 ? (
            <div className="h-64 grid place-items-center text-muted-foreground text-sm">No expenses yet</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={stats.pie} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                    {stats.pie.map((e, i) => (
                      <Cell key={i} fill={CATEGORY_COLORS[e.name] ?? "hsl(var(--primary))"} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Recent */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">Recent transactions</h3>
          <Link to="/app/reports" className="text-sm text-primary hover:underline">View all</Link>
        </div>
        {recent.length === 0 ? (
          <div className="text-center py-12">
            <Sparkles className="h-8 w-8 text-primary mx-auto mb-3" />
            <p className="text-muted-foreground">No transactions yet. Add your first one!</p>
            <Link to="/app/add"><Button variant="hero" className="mt-4">Add transaction</Button></Link>
          </div>
        ) : (
          <ul className="divide-y divide-border/40">
            {recent.map((t) => (
              <li key={t.id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <div className={`h-10 w-10 rounded-xl grid place-items-center ${t.type === "income" ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}`}>
                    {t.type === "income" ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                  </div>
                  <div>
                    <div className="font-medium">{t.category}</div>
                    <div className="text-xs text-muted-foreground">{format(parseISO(t.date), "MMM d, yyyy")}{t.notes ? ` · ${t.notes}` : ""}</div>
                  </div>
                </div>
                <div className={`font-semibold ${t.type === "income" ? "text-success" : ""}`}>
                  {t.type === "income" ? "+" : "−"}{formatCurrency(Number(t.amount))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
