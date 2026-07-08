import LocalProButton from "./LocalProButton.jsx";

export default function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <div className="empty-state empty-state--premium">
      <div className="empty-state-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M12 6v6l4 2" />
          <circle cx="12" cy="12" r="10" />
        </svg>
      </div>
      <h2>{title}</h2>
      <p>{description}</p>
      {onAction && (
        <LocalProButton type="button" className="empty-state-action" onClick={onAction}>
          {actionLabel}
        </LocalProButton>
      )}
    </div>
  );
}
