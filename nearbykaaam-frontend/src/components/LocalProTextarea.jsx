export default function LocalProTextarea({
  label,
  error,
  id,
  className = "",
  ...props
}) {
  const inputId = id || `localpro-textarea-${Math.random().toString(36).slice(2, 8)}`;

  return (
    <div className={["localpro-field", className].filter(Boolean).join(" ")}>
      {label && (
        <label className="localpro-field__label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <textarea id={inputId} className="localpro-field__control localpro-field__control--textarea" {...props} />
      {error && <p className="localpro-field__error">{error}</p>}
    </div>
  );
}
