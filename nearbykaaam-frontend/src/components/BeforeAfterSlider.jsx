import { useRef, useState } from "react";

export default function BeforeAfterSlider({ beforeSrc, afterSrc, beforeAlt = "Before", afterAlt = "After" }) {
  const [position, setPosition] = useState(50);
  const containerRef = useRef(null);
  const draggingRef = useRef(false);

  function handleMove(clientX) {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percent = (x / rect.width) * 100;
    setPosition(Math.min(100, Math.max(0, percent)));
  }

  function onMouseDown() {
    draggingRef.current = true;
  }

  function onMouseMove(event) {
    if (!draggingRef.current) return;
    handleMove(event.clientX);
  }

  function onMouseUp() {
    draggingRef.current = false;
  }

  function onTouchMove(event) {
    if (!draggingRef.current) return;
    handleMove(event.touches[0].clientX);
  }

  function onTouchEnd() {
    draggingRef.current = false;
  }

  return (
    <div
      className="before-after-slider"
      ref={containerRef}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
      onTouchStart={onMouseDown}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      <div className="before-after-image before-after-after">
        <img src={afterSrc} alt={afterAlt} />
      </div>
      <div className="before-after-image before-after-before" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}>
        <img src={beforeSrc} alt={beforeAlt} />
      </div>
      <div className="before-after-divider" style={{ left: `${position}%` }}>
        <span className="before-after-handle" />
      </div>
    </div>
  );
}
