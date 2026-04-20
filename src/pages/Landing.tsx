import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, BarChart3, PiggyBank, Sparkles, ShieldCheck, Wallet, TrendingUp } from "lucide-react";
import hero from "@/assets/hero.jpg";
import { useAuth } from "@/hooks/useAuth";
import { useEffect } from "react";

const features = [
  { icon: Wallet, title: "All your money in one place", desc: "Track income and expenses with one tap. Categorize automatically." },
  { icon: BarChart3, title: "Beautiful insights", desc: "Visualize spending with charts that actually make sense." },
  { icon: PiggyBank, title: "Smart budgets", desc: "Set monthly limits, get alerts before you overspend." },
  { icon: Sparkles, title: "AI assistant", desc: "Ask 'where did I spend most?' and get instant answers." },
  { icon: TrendingUp, title: "Trend detection", desc: "“You spent 25% more on food this month.” We notice." },
  { icon: ShieldCheck, title: "Bank-grade security", desc: "Encrypted, private, and yours alone." },
];

export default function Landing() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!loading && user) navigate("/app", { replace: true });
  }, [loading, user, navigate]);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="container flex items-center justify-between py-6">
        <Link to="/" className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-xl bg-gradient-primary glow grid place-items-center text-primary-foreground font-bold">S</div>
          <span className="font-display text-lg font-bold">SaveUp</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link to="/auth"><Button variant="ghost">Sign in</Button></Link>
          <Link to="/auth?mode=signup"><Button variant="hero">Get started</Button></Link>
        </div>
      </header>

      {/* Hero */}
      <section className="container grid md:grid-cols-2 gap-10 items-center py-12 md:py-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <span className="inline-flex items-center gap-2 glass rounded-full px-3 py-1 text-xs text-muted-foreground mb-5">
            <Sparkles className="h-3 w-3 text-primary" /> AI-powered finance, built for you
          </span>
          <h1 className="font-display text-4xl md:text-6xl font-bold leading-[1.05] tracking-tight">
            Spend smart.<br />
            <span className="gradient-text">Save smarter.</span>
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-md">
            SaveUp is the modern expense tracker for students and young professionals.
            Track money, set budgets, and grow savings with intelligent insights.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/auth?mode=signup">
              <Button variant="hero" size="lg" className="gap-2">
                Start free <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/auth"><Button variant="outline" size="lg">I have an account</Button></Link>
          </div>
          <div className="mt-10 flex gap-8 text-sm text-muted-foreground">
            <div><div className="text-2xl font-bold text-foreground">12k+</div>users tracking</div>
            <div><div className="text-2xl font-bold text-foreground">$4M</div>budgeted</div>
            <div><div className="text-2xl font-bold text-foreground">4.9★</div>avg rating</div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="relative"
        >
          <div className="absolute -inset-6 bg-gradient-primary opacity-20 blur-3xl rounded-full" />
          <div className="relative glass-card overflow-hidden">
            <img src={hero} alt="SaveUp dashboard preview" width={1536} height={1024} className="w-full h-auto" />
          </div>
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 4, repeat: Infinity }}
            className="absolute -bottom-6 -left-4 glass-card p-4 hidden sm:block"
          >
            <div className="text-xs text-muted-foreground">Saved this month</div>
            <div className="text-2xl font-bold gradient-text">+$842.10</div>
          </motion.div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="container py-16 md:py-24">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="font-display text-3xl md:text-4xl font-bold">Everything you need to take control</h2>
          <p className="text-muted-foreground mt-3">No spreadsheets. No noise. Just clarity.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className="glass-card p-6 hover:-translate-y-1 transition-transform"
            >
              <div className="h-10 w-10 rounded-xl bg-primary/15 text-primary grid place-items-center mb-4">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-semibold text-lg">{f.title}</h3>
              <p className="text-sm text-muted-foreground mt-1.5">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container pb-24">
        <div className="glass-card p-10 md:p-14 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-primary opacity-10" />
          <div className="relative">
            <h2 className="font-display text-3xl md:text-4xl font-bold">Ready to save up?</h2>
            <p className="text-muted-foreground mt-3 max-w-xl mx-auto">Join thousands building healthier money habits, one transaction at a time.</p>
            <Link to="/auth?mode=signup"><Button variant="hero" size="lg" className="mt-6 gap-2">Create your free account <ArrowRight className="h-4 w-4" /></Button></Link>
          </div>
        </div>
      </section>

      <footer className="container py-8 text-center text-sm text-muted-foreground border-t border-border/40">
        © {new Date().getFullYear()} SaveUp · Crafted with care
      </footer>
    </div>
  );
}
