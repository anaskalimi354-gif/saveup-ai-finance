import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { CalendarIcon, ArrowDownRight, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import { z } from "zod";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/finance";

const schema = z.object({
  amount: z.number().positive("Amount must be positive").max(10_000_000),
  category: z.string().min(1, "Pick a category"),
  notes: z.string().max(500).optional(),
});

export default function AddTransaction() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [type, setType] = useState<"income" | "expense">("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState<Date>(new Date());
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const cats = type === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    const parsed = schema.safeParse({ amount: num, category, notes });
    if (!parsed.success) { toast.error(parsed.error.errors[0].message); return; }
    if (!user) return;
    setBusy(true);
    const { error } = await supabase.from("transactions").insert({
      user_id: user.id, amount: num, type, category,
      date: format(date, "yyyy-MM-dd"), notes: notes || null,
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`${type === "income" ? "Income" : "Expense"} added`);
    navigate("/app");
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="max-w-xl mx-auto">
      <h1 className="font-display text-3xl font-bold mb-1">Add transaction</h1>
      <p className="text-muted-foreground mb-6">Track every dollar in seconds.</p>

      <div className="glass-card p-6 md:p-8 space-y-6">
        {/* Type toggle */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-secondary">
          <button
            type="button"
            onClick={() => { setType("expense"); setCategory(""); }}
            className={cn("rounded-lg py-2.5 text-sm font-medium transition flex items-center justify-center gap-2",
              type === "expense" ? "bg-destructive text-destructive-foreground glow" : "text-muted-foreground")}
          >
            <ArrowDownRight className="h-4 w-4" /> Expense
          </button>
          <button
            type="button"
            onClick={() => { setType("income"); setCategory(""); }}
            className={cn("rounded-lg py-2.5 text-sm font-medium transition flex items-center justify-center gap-2",
              type === "income" ? "bg-success text-success-foreground glow" : "text-muted-foreground")}
          >
            <ArrowUpRight className="h-4 w-4" /> Income
          </button>
        </div>

        <form onSubmit={submit} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="amount">Amount</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
              <Input id="amount" type="number" step="0.01" min="0" inputMode="decimal"
                value={amount} onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00" className="pl-7 text-lg font-semibold" required />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger><SelectValue placeholder="Choose a category" /></SelectTrigger>
              <SelectContent>
                {cats.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}>
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? format(date, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} initialFocus className={cn("p-3 pointer-events-auto")} />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Coffee with Maya" rows={3} />
          </div>

          <Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy}>
            {busy ? "Saving..." : "Save transaction"}
          </Button>
        </form>
      </div>
    </motion.div>
  );
}
