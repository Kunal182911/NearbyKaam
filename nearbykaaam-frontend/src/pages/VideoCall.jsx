import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";
import apiClient from "../api/client";
import { buildWebSocketUrl, createWebSocketTicket } from "../api/websocket.js";
import LocalProButton from "../components/LocalProButton.jsx";

const ICE_SERVERS = [{ urls: "stun:stun.l.google.com:19302" }];

export default function VideoCall() {
  const { bookingId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [permissionError, setPermissionError] = useState("");
  const [socketState, setSocketState] = useState("connecting");
  const [liveEstimate, setLiveEstimate] = useState(null);
  const [parts, setParts] = useState({ labor: "", parts: "" });
  const [estimatorSaving, setEstimatorSaving] = useState(false);

  const peerRef = useRef(null);
  const wsRef = useRef(null);
  const timerRef = useRef(null);
  const debounceRef = useRef(null);
  const callStartRef = useRef(null);
  const localStreamRef = useRef(null);
  const partsRef = useRef(parts);

  const isProvider = user?.role === "provider";

  const sendSocketMessage = useCallback((payload) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  const connectWebSocket = useCallback(async () => {
    setSocketState("connecting");
    try {
      const ticket = await createWebSocketTicket();
      const wsUrl = buildWebSocketUrl(`/ws/inspection/${bookingId}/`, { ticket });
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;
      ws.onopen = () => setSocketState("connected");
      ws.onerror = () => setSocketState("error");
      ws.onclose = () => setSocketState("disconnected");
      ws.onmessage = async (event) => {
        let payload;
        try {
          payload = JSON.parse(event.data);
        } catch {
          return;
        }
        if (payload.type === "live-estimate") {
          setLiveEstimate(payload.estimate);
          return;
        }
        if (!peerRef.current) return;
        if (payload.type === "offer") {
          await peerRef.current.setRemoteDescription(payload);
          const answer = await peerRef.current.createAnswer();
          await peerRef.current.setLocalDescription(answer);
          sendSocketMessage({ type: "answer", sdp: answer.sdp });
        } else if (payload.type === "answer") {
          await peerRef.current.setRemoteDescription(payload);
        } else if (payload.type === "ice-candidate" && payload.candidate) {
          try {
            await peerRef.current.addIceCandidate(payload.candidate);
          } catch {
            // ignore bad ICE candidates
          }
        }
      };
    } catch {
      setSocketState("error");
    }
  }, [bookingId, sendSocketMessage]);

  const closeCall = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (peerRef.current) {
      peerRef.current.ontrack = null;
      peerRef.current.onicecandidate = null;
      peerRef.current.close();
      peerRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.onclose = null;
      if (wsRef.current.readyState === WebSocket.OPEN) wsRef.current.close(1000, "end-call");
      wsRef.current = null;
    }
    setLocalStream(null);
    setRemoteStream(null);
    setSocketState("disconnected");
  }, []);

  const createOffer = useCallback(async () => {
    if (!peerRef.current || !localStreamRef.current) return;
    const offer = await peerRef.current.createOffer();
    await peerRef.current.setLocalDescription(offer);
    sendSocketMessage({ type: "offer", sdp: offer.sdp });
  }, [sendSocketMessage]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        await apiClient.post(`/bookings/${bookingId}/inspection/`);
        await connectWebSocket();
      } catch (err) {
        if (!cancelled) setPermissionError(err.response?.data?.detail || "Could not start inspection.");
      }
    }

    init();

    return () => {
      cancelled = true;
      closeCall();
    };
  }, [bookingId, closeCall, connectWebSocket]);

  useEffect(() => {
    if (!localStream) return;
    localStreamRef.current = localStream;
    if (!peerRef.current) {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      peerRef.current = pc;
      localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));
      pc.ontrack = (event) => {
        setRemoteStream((current) => {
          if (current) return current;
          return event.streams[0] ?? new MediaStream();
        });
      };
      pc.onicecandidate = (event) => {
        if (!event.candidate) return;
        sendSocketMessage({ type: "ice-candidate", candidate: event.candidate.toJSON() });
      };
    }
  }, [localStream, sendSocketMessage]);

  async function startMedia() {
    setPermissionError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      setLocalStream(stream);
      callStartRef.current = Date.now();
      timerRef.current = setInterval(() => {
        setCallSeconds((current) => current + 1);
      }, 1000);
    } catch (err) {
      if (err.name === "NotAllowedError") {
        setPermissionError("Camera and microphone access was denied. Please allow permissions and reload.");
      } else if (err.name === "NotFoundError") {
        setPermissionError("No camera or microphone detected on this device.");
      } else {
        setPermissionError("Unable to access media devices.");
      }
    }
  }

  async function endCall() {
    closeCall();
    try {
      await apiClient.patch(`/bookings/${bookingId}/status/`, { status: "quoted" });
    } catch {
      // ignore final transition errors
    }
    navigate(`/bookings/${bookingId}`);
  }

  const toggleMute = useCallback(() => {
    if (!localStream) return;
    const track = localStream.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setIsMuted(!track.enabled);
  }, [localStream]);

  const toggleCamera = useCallback(() => {
    if (!localStream) return;
    const track = localStream.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setIsCameraOff(!track.enabled);
  }, [localStream]);

  const estimateTotal = useMemo(() => {
    if (!liveEstimate) return null;
    try {
      const data = typeof liveEstimate === "string" ? JSON.parse(liveEstimate) : liveEstimate;
      const itemsTotal = (data.items || []).reduce((sum, item) => sum + Number(item.cost || 0), 0);
      const partsTotal = Number(data.parts || 0);
      const laborTotal = Number(data.labor || 0);
      return itemsTotal + partsTotal + laborTotal;
    } catch {
      return null;
    }
  }, [liveEstimate]);

  function handleEstimateChange(field, value) {
    const nextParts = { ...partsRef.current, [field]: value };
    partsRef.current = nextParts;
    setParts(nextParts);
    setEstimatorSaving(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const estimate = {
          labor: Number(nextParts.labor || 0),
          parts: Number(nextParts.parts || 0),
          items: [],
        };
        const response = await apiClient.patch(`/bookings/${bookingId}/live-estimate/`, { estimate });
        setLiveEstimate(response.data.live_estimate ?? response.data);
      } catch {
        // ignore silent failures
      } finally {
        setEstimatorSaving(false);
      }
    }, 600);
  }

  useEffect(() => {
    if (socketState === "connected" && localStream && peerRef.current && !peerRef.current.localDescription) {
      createOffer();
    }
  }, [createOffer, socketState, localStream]);

  return (
    <div className="video-call-page">
      {permissionError && (
        <div className="video-error-banner">
          <p>{permissionError}</p>
          <LocalProButton onClick={() => window.location.reload()}>Reload</LocalProButton>
        </div>
      )}

      <div className="video-main">
        <video ref={(node) => { if (node && remoteStream) node.srcObject = remoteStream; }} autoPlay playsInline className="remote-video" />
        {localStream && (
          <video ref={(node) => { if (node) node.srcObject = localStream; }} autoPlay playsInline muted className="local-video" />
        )}
        {!localStream && !permissionError && (
          <div className="video-start-overlay">
            <LocalProButton onClick={startMedia}>Start camera</LocalProButton>
          </div>
        )}
      </div>

      <div className="video-controls">
        <LocalProButton variant={isMuted ? "danger" : "secondary"} className="video-control-button" onClick={toggleMute} disabled={!localStream}>
          {isMuted ? "Unmute" : "Mute"}
        </LocalProButton>
        <LocalProButton variant={isCameraOff ? "danger" : "secondary"} className="video-control-button" onClick={toggleCamera} disabled={!localStream}>
          {isCameraOff ? "Camera on" : "Camera off"}
        </LocalProButton>
        <LocalProButton variant="danger" className="video-control-button" onClick={endCall}>End call</LocalProButton>
      </div>

      <div className="video-meta">
        <strong>Call timer</strong>
        <span>{formatSeconds(callSeconds)}</span>
        <span>{socketState}</span>
      </div>

      {isProvider ? (
        <div className="estimator-sidebar">
          <h3>Live estimator</h3>
          <label className="form-field">
            <span>Labor cost (Rs.)</span>
            <input type="number" min="0" value={parts.labor} onChange={(e) => handleEstimateChange("labor", e.target.value)} />
          </label>
          <label className="form-field">
            <span>Parts cost (Rs.)</span>
            <input type="number" min="0" value={parts.parts} onChange={(e) => handleEstimateChange("parts", e.target.value)} />
          </label>
          {estimatorSaving && <p className="form-success">Saving estimate...</p>}
          {estimateTotal !== null && (
            <div className="estimate-total">
              <strong>Estimated total</strong>
              <span>Rs. {estimateTotal.toFixed(2)}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="estimate-receipt">
          <h3>Live estimate</h3>
          {estimateTotal !== null ? (
            <p>Estimated total: <strong>Rs. {estimateTotal.toFixed(2)}</strong></p>
          ) : (
            <p>Waiting for provider estimate...</p>
          )}
        </div>
      )}
    </div>
  );
}

function formatSeconds(value) {
  const minutes = Math.floor(value / 60);
  const seconds = value % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}
