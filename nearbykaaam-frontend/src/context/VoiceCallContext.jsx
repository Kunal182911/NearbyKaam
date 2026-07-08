import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

import { buildWebSocketUrl, createWebSocketTicket } from "../api/websocket";

const VoiceCallContext = createContext(null);

export function VoiceCallProvider({ children }) {
  const [activeCall, setActiveCall] = useState(null);
  const [callState, setCallState] = useState("idle");
  const [callSeconds, setCallSeconds] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const localStreamRef = useRef(null);
  const peerRef = useRef(null);
  const wsRef = useRef(null);
  const timerRef = useRef(null);

  const resetState = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (peerRef.current) {
      peerRef.current.ontrack = null;
      peerRef.current.onicecandidate = null;
      peerRef.current.close();
    }
    if (wsRef.current) {
      wsRef.current.onclose = null;
      if (wsRef.current.readyState === WebSocket.OPEN) wsRef.current.close(1000, "end-call");
    }
    localStreamRef.current = null;
    peerRef.current = null;
    wsRef.current = null;
    setCallState("idle");
    setActiveCall(null);
    setCallSeconds(0);
    setIsMuted(false);
  }, []);

  const startCall = useCallback(async (bookingId) => {
    resetState();
    setActiveCall({ bookingId });
    setCallState("connecting");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;

      const ticket = await createWebSocketTicket();
      const ws = new WebSocket(buildWebSocketUrl(`/ws/inspection/${bookingId}/`, { ticket, type: "voice" }));
      wsRef.current = ws;

      const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
      peerRef.current = pc;
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      ws.onopen = () => {
        setCallState("ringing");
        const offer = pc.createOffer();
        pc.setLocalDescription(offer);
        ws.send(JSON.stringify({ type: "offer", sdp: offer.sdp }));
      };

      ws.onmessage = async (event) => {
        let payload;
        try {
          payload = JSON.parse(event.data);
        } catch {
          return;
        }
        if (payload.type === "answer") {
          await pc.setRemoteDescription(payload);
          setCallState("connected");
          timerRef.current = setInterval(() => {
            setCallSeconds((s) => s + 1);
          }, 1000);
        } else if (payload.type === "ice-candidate" && payload.candidate) {
          try {
            await pc.addIceCandidate(payload.candidate);
          } catch {
            // ignore bad candidates
          }
        }
      };

      ws.onerror = () => setCallState("error");
      ws.onclose = () => resetState();
    } catch (err) {
      if (err.name === "NotAllowedError") {
        setCallState("permission-denied");
      } else if (err.name === "NotFoundError") {
        setCallState("no-device");
      } else {
        setCallState("error");
      }
      resetState();
    }
  }, [resetState]);

  const endCall = useCallback(() => {
    resetState();
  }, [resetState]);

  const toggleMute = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const track = stream.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setIsMuted(!track.enabled);
  }, []);

  useEffect(() => {
    return () => resetState();
  }, [resetState]);

  const value = {
    activeCall,
    callState,
    callSeconds,
    isMuted,
    startCall,
    endCall,
    toggleMute,
  };

  return <VoiceCallContext.Provider value={value}>{children}</VoiceCallContext.Provider>;
}

export function useVoiceCall() {
  return useContext(VoiceCallContext);
}
