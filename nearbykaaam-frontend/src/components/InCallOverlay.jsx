import { useVoiceCall } from "../context/VoiceCallContext.jsx";
import LocalProButton from "./LocalProButton.jsx";

export default function InCallOverlay() {
  const { activeCall, callState, callSeconds, isMuted, endCall, toggleMute } = useVoiceCall();

  if (!activeCall) return null;

  return (
    <div className="in-call-overlay">
      <div className="in-call-header">
        <div className="in-call-info">
          <strong>In-call overlay</strong>
          <span>{formatSeconds(callSeconds)}</span>
        </div>
        <div className="in-call-actions">
          <LocalProButton variant={isMuted ? "danger" : "secondary"} className="in-call-pill-button" onClick={toggleMute}>
            {isMuted ? "Unmute" : "Mute"}
          </LocalProButton>
          <LocalProButton variant="danger" className="in-call-pill-button" onClick={endCall}>
            End call
          </LocalProButton>
        </div>
      </div>
      {callState === "connecting" && <p className="in-call-status">Connecting...</p>}
      {callState === "ringing" && <p className="in-call-status">Ringing...</p>}
      {callState === "permission-denied" && (
        <p className="in-call-status in-call-error">Microphone access was denied. Please allow permissions and try again.</p>
      )}
      {callState === "no-device" && <p className="in-call-status in-call-error">No microphone detected on this device.</p>}
      {callState === "error" && <p className="in-call-status in-call-error">Call failed. Please try again.</p>}
    </div>
  );
}

function formatSeconds(value) {
  const minutes = Math.floor(value / 60);
  const seconds = value % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}
