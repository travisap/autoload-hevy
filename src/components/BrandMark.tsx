export function BrandMark({
  size = 28,
  withWordmark = true,
}: {
  size?: number;
  withWordmark?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="9" fill="#1D4ED8" />
        <path
          d="M7 16h18"
          stroke="#DBEAFE"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <rect x="5.2" y="11.2" width="3.2" height="9.6" rx="1.1" fill="#93C5FD" />
        <rect x="23.6" y="11.2" width="3.2" height="9.6" rx="1.1" fill="#93C5FD" />
        <path
          d="M16 22.5V10.2M16 10.2l-3.1 3.1M16 10.2l3.1 3.1"
          stroke="#F8FBFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {withWordmark ? (
        <span className="display text-2xl tracking-[0.08em]">AUTOLOAD</span>
      ) : null}
    </span>
  );
}
