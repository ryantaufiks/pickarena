import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = React.ComponentProps<typeof Input> & {
  label: string;
  name: string;
  errors?: string[];
  hint?: string;
};

export function Field({ label, name, errors, hint, ...inputProps }: Props) {
  const error = errors?.[0];
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name} className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</Label>
      <Input id={name} name={name} aria-invalid={!!error} className="h-12 rounded-xl bg-card px-4 text-base md:text-sm" {...inputProps} />
      {error ? <p className="text-xs text-destructive">{error}</p> : hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
