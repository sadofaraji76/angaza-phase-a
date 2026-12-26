import { useEffect, useRef, useState } from 'react';
import { socket } from '../api/socket';

const ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export default function ViewerLive({ liveId = 'demo-live-001' }) {
  const remoteVideoRef = useRef(null);
  const pcRef = useRef(null);
  const [isLive, setIsLive] = useState(false);
  const [error, setError] = useState('');

  const joinLive = () => {
    setError('');
    socket.emit('live:join', { liveId });
  };

  useEffect(() => {
    const onStarted = () => setIsLive(true);
    const onEnded = () => {
      setIsLive(false);
      if (pcRef.current) { pcRef.current.close(); pcRef.current = null; }
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    };
    const onOffer = async ({ offer, from }) => {
      const pc = new RTCPeerConnection(ICE_CONFIG);
      pcRef.current = pc;
      pc.ontrack = (e) => {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = e.streams[0];
        }
      };
      pc.onicecandidate = (e) => {
        if (e.candidate) socket.emit('webrtc:ice', { candidate: e.candidate, to: from });
      };
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('webrtc:answer', { answer, to: from });
    };
    const onIce = async ({ candidate }) => {
      if (pcRef.current) {
        try { await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate)); } catch (e) {}
      }
    };

    socket.on('live:started', onStarted);
    socket.on('live:ended', onEnded);
    socket.on('webrtc:offer', onOffer);
    socket.on('webrtc:ice', onIce);

    return () => {
      socket.off('live:started', onStarted);
      socket.off('live:ended', onEnded);
      socket.off('webrtc:offer', onOffer);
      socket.off('webrtc:ice', onIce);
      if (pcRef.current) pcRef.current.close();
    };
  }, [liveId]);

  return (
    <section style={{ marginTop: 20, padding: 15, border: '2px solid #0057B8', borderRadius: 8, background: '#f4f8ff' }}>
      <h2>📺 Mteja — Tazama Live</h2>
      {error && <p style={{ color: 'red' }}>❌ {error}</p>}

      <div style={{ background: '#000', borderRadius: 8, overflow: 'hidden', minHeight: 180, marginBottom: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          controls
          style={{ width: '100%', maxHeight: 260, background: '#000' }}
        />
      </div>

      {!isLive ? (
        <button onClick={joinLive} style={{ padding: '10px 20px', background: '#0057B8', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 'bold' }}>
          📺 Jiunge na Live
        </button>
      ) : (
        <p style={{ color: '#1a7f37', fontWeight: 'bold' }}>🔴 Live inaendelea...</p>
      )}
    </section>
  );
}
