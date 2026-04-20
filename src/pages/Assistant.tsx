import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Sparkles, Send, User as UserIcon } from "lucide-react";
import { monthKey } from "@/lib/finance";
import { toast } from "sonner";

type Msg = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "Where did I spend the most this month?",
  "How much can I save next month?",
  "What category should I cut back on?",
];

export default function Assistant() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "Hi! I'm your SaveUp assistant. Ask me about your spending or how to save more." },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || !user || busy) return;
    setInput("");
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setBusy(true);

    try {
      // Build context for the AI
      const { data: txns } = await supabase
        .from("transactions").select("amount,type,category,date")
        .eq("user_id", user.id).order("date", { ascending: false }).limit(200);
      const { data: budget } = await supabase
        .from("budgets").select("monthly_limit").eq("user_id", user.id).eq("month", monthKey(new Date())).maybeSingle();

      const thisKey = monthKey(new Date()).slice(0, 7);
      const monthTxns = (txns ?? []).filter(t => t.date.startsWith(thisKey));
      const byCat: Record<string, number> = {};
      monthTxns.forEach(t => { if (t.type === "expense") byCat[t.category] = (byCat[t.category] ?? 0) + Number(t.amount); });
      const totalIncome = monthTxns.filter(t => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
      const totalExpense = monthTxns.filter(t => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);

      const context = {
        currency: "USD",
        thisMonth: {
          income: totalIncome, expense: totalExpense, net: totalIncome - totalExpense,
          byCategory: byCat, budgetLimit: budget?.monthly_limit ?? null,
        },
        recentTransactions: (txns ?? []).slice(0, 50),
      };

      const { data, error } = await supabase.functions.invoke("ai-assistant", {
        body: { messages: next.map(m => ({ role: m.role, content: m.content })), context },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setMessages([...next, { role: "assistant", content: data.reply }]);
    } catch (e: any) {
      toast.error(e.message ?? "AI failed to respond");
      setMessages([...next, { role: "assistant", content: "Sorry, I couldn't reach the assistant. Please try again." }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl mx-auto flex flex-col h-[calc(100vh-9rem)]">
      <div className="flex items-center gap-2 mb-4">
        <div className="h-10 w-10 rounded-xl bg-gradient-primary glow grid place-items-center text-primary-foreground"><Sparkles className="h-5 w-5" /></div>
        <div>
          <h1 className="font-display text-2xl font-bold">AI Assistant</h1>
          <p className="text-xs text-muted-foreground">Your personal finance coach</p>
        </div>
      </div>

      <div className="glass-card flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
              <div className={`h-8 w-8 flex-shrink-0 rounded-lg grid place-items-center ${m.role === "user" ? "bg-secondary" : "bg-gradient-primary text-primary-foreground"}`}>
                {m.role === "user" ? <UserIcon className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
              </div>
              <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${m.role === "user" ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-secondary rounded-tl-sm"}`}>
                {m.content}
              </div>
            </div>
          ))}
          {busy && (
            <div className="flex gap-3">
              <div className="h-8 w-8 rounded-lg bg-gradient-primary grid place-items-center"><Sparkles className="h-4 w-4 text-primary-foreground" /></div>
              <div className="bg-secondary px-4 py-3 rounded-2xl rounded-tl-sm">
                <div className="flex gap-1">
                  <span className="h-2 w-2 rounded-full bg-muted-foreground animate-pulse" />
                  <span className="h-2 w-2 rounded-full bg-muted-foreground animate-pulse" style={{ animationDelay: "0.2s" }} />
                  <span className="h-2 w-2 rounded-full bg-muted-foreground animate-pulse" style={{ animationDelay: "0.4s" }} />
                </div>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {messages.length <= 1 && (
          <div className="px-5 pb-2 flex flex-wrap gap-2">
            {SUGGESTIONS.map(s => (
              <button key={s} onClick={() => send(s)} className="text-xs px-3 py-1.5 rounded-full glass hover:bg-secondary transition">
                {s}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => { e.preventDefault(); send(); }}
          className="border-t border-border/40 p-3 flex gap-2"
        >
          <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about your finances..." disabled={busy} />
          <Button type="submit" variant="hero" size="icon" disabled={busy || !input.trim()}><Send className="h-4 w-4" /></Button>
        </form>
      </div>
    </motion.div>
  );
}
