interface SpinnerProps {
  size?: number;
  color?: string;
}

export default function Spinner({ size = 24, color = "var(--color-primary)" }: SpinnerProps) {
  return (
    <div className="flex items-center justify-center p-2">
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className="animate-spin [animation-duration:0.8s]"
      >
        <circle
          cx="12"
          cy="12"
          r="10"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="31.4 31.4"
          opacity={0.2}
        />
        <circle
          cx="12"
          cy="12"
          r="10"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="31.4 31.4"
          strokeDashoffset="15"
        />
      </svg>
    </div>
  );
}
