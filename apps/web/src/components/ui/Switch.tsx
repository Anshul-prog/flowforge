interface SwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** Track color when on (default = green, matching the design). */
  onColor?: string;
  disabled?: boolean;
  title?: string;
}

/** Pill toggle matching the design's status switches. */
export function Switch({ checked, onChange, onColor = '#22C55E', disabled, title }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      title={title}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        if (!disabled) onChange(!checked);
      }}
      className="relative h-[21px] w-[38px] shrink-0 rounded-full transition-colors disabled:opacity-50"
      style={{ background: checked ? onColor : '#1E1E2E' }}
    >
      <span
        className="absolute top-[2.5px] h-4 w-4 rounded-full bg-white transition-[left]"
        style={{ left: checked ? '19px' : '2.5px' }}
      />
    </button>
  );
}
