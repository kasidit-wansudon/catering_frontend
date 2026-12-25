type NumberInputProps = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step?: string;
  placeholder?: string;
  className?: string;
};

// A number field that can be empty: the value is then NaN, not 0, and numberError() asks for it.
export function NumberInput({ label, value, onChange, ...rest }: NumberInputProps) {
  return (
    <input
      type="number"
      aria-label={label}
      value={Number.isNaN(value) ? "" : value}
      onChange={(event) => onChange(event.target.value === "" ? NaN : Number(event.target.value))}
      {...rest}
    />
  );
}
