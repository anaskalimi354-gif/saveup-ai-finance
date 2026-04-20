export const EXPENSE_CATEGORIES = [
  "Food & Drink",
  "Groceries",
  "Transport",
  "Rent & Bills",
  "Shopping",
  "Entertainment",
  "Health",
  "Education",
  "Travel",
  "Other",
] as const;

export const INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Allowance",
  "Investment",
  "Gift",
  "Other",
] as const;

export const CATEGORY_COLORS: Record<string, string> = {
  "Food & Drink": "hsl(158 84% 48%)",
  "Groceries": "hsl(180 80% 50%)",
  "Transport": "hsl(220 90% 65%)",
  "Rent & Bills": "hsl(268 83% 65%)",
  "Shopping": "hsl(320 80% 60%)",
  "Entertainment": "hsl(38 95% 60%)",
  "Health": "hsl(0 75% 60%)",
  "Education": "hsl(200 90% 60%)",
  "Travel": "hsl(140 70% 55%)",
  "Other": "hsl(220 12% 55%)",
  "Salary": "hsl(158 84% 48%)",
  "Freelance": "hsl(180 80% 50%)",
  "Allowance": "hsl(220 90% 65%)",
  "Investment": "hsl(268 83% 65%)",
  "Gift": "hsl(320 80% 60%)",
};

export function formatCurrency(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(n);
}

export function monthKey(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
}
