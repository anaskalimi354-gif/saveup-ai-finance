import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { formatCurrency, monthKey } from "@/lib/finance";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Wallet } from "lucide-react";

export default function Budget() {
  const { user } = useAuth();
  const [limit, setLimit] = useState<string>("");
  const [savedLimit, setSavedLimit] = useState<number | null>(null);
  const [spent, setSpent] = useState(0);
  const [busy, setBusy] = useState(false);
  const month = monthKey(new Date());

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: b }, { data: t }] = await Promise.all([
        supabase.from("budgets").select("*").eq("user_id", user.id).eq("month", month).maybeSingle(),
        supabase.from("transactions").select("amount,type,date").eq("user_id", user.id).eq("type", "expense"),
      ]);
      if (b) { setSavedLimit(Number(b.monthly_limit)); setLimit(String(b.monthly_limit)); }
      const s = (t ?? []).filter((x) => x.date.startsWith(month.slice(0, 7))).reduce((acc, x) => acc + Number(x.amount), 0);
      setSpent(s);
    })();
  }, [user, month]);

  const pct = useMemo(() => savedLimit && savedLimit > 0 ? Math.min(100, (spent / savedLimit) * 100) : 0, [spent, savedLimit]);
  const remaining = (savedLimit ?? 0) - spent;
  const over = savedLimit !== null && spent > savedLimit;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const n = Number(limit);
    if (!n || n <= 0) { toast.error("Enter a positive number"); return; }
    setBusy(true);
    const { error } = await supabase.from("budgets").upsert(
      { user_id: user.id, month, monthly_limit: n }, { onConflict: "user_id,month" }
    );
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setSavedLimit(n);
    toast.success("Budget updated");
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-2xl">
      <div>
        <h1 className="font-display text-3xl font-bold">Monthly budget</h1>
        <p className="text-muted-foreground">Set a limit for this month and stay on track.</p>
      </div>

      <div className="glass-card p-6 md:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-primary/15 text-primary grid place-items-center"><Wallet className="h-5 w-5" /></div>
          <div>
            <div className="text-sm text-muted-foreground">Spent this month</div>
            <div className="text-2xl font-bold">{formatCurrency(spent)}{savedLimit !== null && <span className="text-muted-foreground text-base font-normal"> / {formatCurrency(savedLimit)}</span>}</div>
          </div>
        </div>

        {savedLimit !== null && (
          <div className="space-y-2">
            <Progress value={pct} className={over ? "[&>div]:bg-destructive" : pct > 80 ? "[&>div]:bg-warning" : ""} />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{pct.toFixed(0)}% used</span>
              <span>{remaining >= 0 ? `${formatCurrency(remaining)} left` : `${formatCurrency(Math.abs(remaining))} over`}</span>
            </div>
          </div>
        )}

        {savedLimit !== null && (
          over ? (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/30 text-sm">
              <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0" />
              <div>You've exceeded your budget by <strong>{formatCurrency(Math.abs(remaining))}</strong>. Consider reviewing your top categories.</div>
            </div>
          ) : pct > 80 ? (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-warning/10 border border-warning/30 text-sm">
              <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0" />
              <div>Heads up — you're at {pct.toFixed(0)}% of your monthly budget.</div>
            </div>
          ) : (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-success/10 border border-success/30 text-sm">
              <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0" />
              <div>You're on track. Keep it up!</div>
            </div>
          )
        )}

        <form onSubmit={save} className="space-y-3 border-t border-border/40 pt-6">
          <Label htmlFor="lim">Set monthly limit</Label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
              <Input id="lim" type="number" step="0.01" min="0" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="1000" className="pl-7" />
            </div>
            <Button type="submit" variant="hero" disabled={busy}>{busy ? "Saving..." : savedLimit !== null ? "Update" : "Set"}</Button>
          </div>
        </form>
      </div>
    </motion.div>
  );
}
