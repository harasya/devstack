interface LogoProps {
  className?: string;
  size?: number;
}

export default function Logo({ className = "", size = 28 }: LogoProps) {
  return (
    <img
      src="/logo.svg"
      width={size}
      height={size}
      className={className}
      alt="Devstack logo"
      style={{ display: "block" }}
    />
  );
}
