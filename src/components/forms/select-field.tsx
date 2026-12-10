import { ChevronDown } from "lucide-react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Props = React.ComponentProps<"select"> & {
  label: string;
  name: string;
  errors?: string[];
  hint?: string;
  options: { value: string; label: string }[];
};

/** Native select styled to match <Field>, so it submits with plain FormData. */
export function SelectField({ label, name, errors, hint, options, className, ...props }: Props) {
  const error = errors?.[0];
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name} className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</Label>
      <div className="relative">
        <select
          id={name}
          name={name}
          aria-invalid={!!error}
          className={cn(
            "h-12 w-full appearance-none rounded-xl border border-input bg-card pl-4 pr-10 text-base outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm",
            className,
          )}
          {...props}
        >
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      </div>
      {error ? <p className="text-xs text-destructive">{error}</p> : hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
