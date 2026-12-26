import { useEffect, useRef, useState } from 'react';
import { socket } from '../api/socket';

const ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export default function HostLive({ liveId = 'demo-live-001' }) {
  const localVideoRef = useRef(null);
  const streamRef = useRef(null);
  const peersRef = useRef(new Map()); // viewerId -> RTCPeerConnection
  const [isLive, setIsLive] = useState(false);
  const [error, setError] = useState('');
  const [viewerCount, setViewerCount] = useState(0);

  const startLive = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: true,
      });
      streamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
        localVideoRef.current.play();
      }
      socket.emit('live:start', { liveId });
      setIsLive(true);
    } catch (e) {
      setError('Kamera haipatikani: ' + e.message);
    }
  };

  const stopLive = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    peersRef.current.forEach((pc) => pc.close());
    peersRef.current.clear();
    socket.emit('live:end', { liveId });
    setIsLive(false);
  };

  const createPeerForViewer = (viewerId) => {
    const pc = new RTCPeerConnection(ICE_CONFIG);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => pc.addTrack(track, streamRef.current));
    }
    pc.onicecandidate = (e) => {
      if (e.candidate) {
        socket.emit('webrtc:ice', { candidate: e.candidate, to: viewerId });
      }
    };
    peersRef.current.set(viewerId, pc);
    return pc;
  };

  useEffect(() => {
    const onViewerJoined = async ({ viewerId }) => {
      if (!isLive) return;
      const pc = createPeerForViewer(viewerId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit('webrtc:offer', { liveId, offer, to: viewerId });
    };
    const onAnswer = async ({ answer, from }) => {
      const pc = peersRef.current.get(from);
      if (pc) await pc.setRemoteDescription(new RTCSessionDescription(answer));
    };
    const onIce = async ({ candidate, from }) => {
      const pc = peersRef.current.get(from);
      if (pc) {
        try { await pc.addIceCandidate(new RTCIceCandidate(candidate)); } catch (e) {}
      }
    };
    const onViewerCount = ({ count }) => setViewerCount(count);

    socket.on('viewer:joined', onViewerJoined);
    socket.on('webrtc:answer', onAnswer);
    socket.on('webrtc:ice', onIce);
    socket.on('live:viewerCount', onViewerCount);

    return () => {
      socket.off('viewer:joined', onViewerJoined);
      socket.off('webrtc:answer', onAnswer);
      socket.off('webrtc:ice', onIce);
      socket.off('live:viewerCount', onViewerCount);
    };
  }, [isLive, liveId]);

  return (
    <section style={{ marginTop: 20, padding: 15, border: '2px solid #1a7f37', borderRadius: 8, background: '#f0fdf4' }}>
      <h2>🎥 Muuzaji — Anza Live (Host)</h2>
      {error && <p style={{ color: 'red' }}>❌ {error}</p>}

      <div style={{ background: '#000', borderRadius: 8, overflow: 'hidden', minHeight: 180, marginBottom: 10 }}>
        <video
          ref={localVideoRef}
          autoPlay
          muted
          playsInline
          style={{ width: '100%', maxHeight: 260, background: '#000' }}
        />
      </div>

      {!isLive ? (
        <button onClick={startLive} style={{ padding: '10px 20px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 'bold' }}>
          🔴 Anza Live
        </button>
      ) : (
        <div>
          <button onClick={stopLive} style={{ padding: '10px 20px', background: '#555', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 'bold' }}>
            ⏹ Maliza Live
          </button>
          <span style={{ marginLeft: 12 }}>👥 Watazamaji: <strong>{viewerCount}</strong></span>
        </div>
      )}
    </section>
  );
}
