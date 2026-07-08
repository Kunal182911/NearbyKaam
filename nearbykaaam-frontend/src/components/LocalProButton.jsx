export default function LocalProButton({
  variant = "primary",
  className = "",
  children,
  disabled = false,
  type = "button",
  ...props
}) {
  const variantClass = `localpro-button--${variant}`;

  return (
    <button
      type={type}
      className={["localpro-button", variantClass, className].filter(Boolean).join(" ")}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
