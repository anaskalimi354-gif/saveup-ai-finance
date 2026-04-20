import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Moon, Sun, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Profile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [dark, setDark] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("display_name,dark_mode").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => {
        if (data) {
          setName(data.display_name ?? "");
          setDark(data.dark_mode);
          document.documentElement.classList.toggle("dark", data.dark_mode);
        }
      });
  }, [user]);

  const toggleDark = async (val: boolean) => {
    setDark(val);
    document.documentElement.classList.toggle("dark", val);
    if (user) await supabase.from("profiles").update({ dark_mode: val }).eq("user_id", user.id);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    const { error } = await supabase.from("profiles").update({ display_name: name }).eq("user_id", user.id);
    setBusy(false);
    if (error) toast.error(error.message); else toast.success("Profile updated");
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate("/", { replace: true });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Profile</h1>
        <p className="text-muted-foreground">Manage your account and preferences.</p>
      </div>

      <div className="glass-card p-6 md:p-8 space-y-6">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-2xl bg-gradient-primary glow grid place-items-center text-primary-foreground text-2xl font-bold">
            {(name || user?.email || "U").charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="font-semibold text-lg">{name || "Your name"}</div>
            <div className="text-sm text-muted-foreground">{user?.email}</div>
          </div>
        </div>

        <form onSubmit={save} className="space-y-3">
          <Label htmlFor="name">Display name</Label>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          <Button type="submit" variant="hero" disabled={busy}>{busy ? "Saving..." : "Save changes"}</Button>
        </form>
      </div>

      <div className="glass-card p-6">
        <h3 className="font-semibold mb-4">Preferences</h3>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {dark ? <Moon className="h-5 w-5 text-primary" /> : <Sun className="h-5 w-5 text-warning" />}
            <div>
              <div className="font-medium">Dark mode</div>
              <div className="text-xs text-muted-foreground">Easier on the eyes at night</div>
            </div>
          </div>
          <Switch checked={dark} onCheckedChange={toggleDark} />
        </div>
      </div>

      <div className="glass-card p-6">
        <Button variant="outline" onClick={signOut} className="gap-2"><LogOut className="h-4 w-4" /> Sign out</Button>
      </div>
    </motion.div>
  );
}
