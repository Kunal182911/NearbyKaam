export default function LocalProBadge({
  children,
  status = "neutral",
  className = "",
  ...props
}) {
  return (
    <span className={["localpro-badge", `localpro-badge--${status}`, className].filter(Boolean).join(" ")} {...props}>
      {children}
    </span>
  );
}
