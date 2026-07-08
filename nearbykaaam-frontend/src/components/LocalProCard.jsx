export default function LocalProCard({
  children,
  className = "",
  title,
  subtitle,
  footer,
  ...props
}) {
  return (
    <section className={["localpro-card", className].filter(Boolean).join(" ")} {...props}>
      {(title || subtitle) && (
        <div className="localpro-card__header">
          {title && <h3 className="localpro-card__title">{title}</h3>}
          {subtitle && <p className="localpro-card__subtitle">{subtitle}</p>}
        </div>
      )}
      <div className="localpro-card__body">{children}</div>
      {footer && <div className="localpro-card__footer">{footer}</div>}
    </section>
  );
}
