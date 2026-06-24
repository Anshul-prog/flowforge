/** FlowForge mark — three nodes wired together, on the brand gradient tile. */
export function Logo({ size = 30, rounded = 8 }: { size?: number; rounded?: number }) {
  const inner = Math.round(size * 0.56);
  return (
    <div
      className="flex shrink-0 items-center justify-center bg-gradient-to-br from-brand to-violet"
      style={{ width: size, height: size, borderRadius: rounded }}
    >
      <svg width={inner} height={inner} viewBox="0 0 24 24" fill="none">
        <circle cx="5" cy="12" r="2.6" fill="#fff" />
        <circle cx="18" cy="6" r="2.6" fill="#fff" />
        <circle cx="18" cy="18" r="2.6" fill="#fff" />
        <path d="M7.4 11 L15.6 6.6 M7.4 13 L15.6 17.4" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </div>
  );
}
