import { useState, useEffect } from 'react';
import { api } from '../api/client';
import { socket } from '../api/socket';
import LivePlayer from '../components/LivePlayer';
import AICoHost from '../components/AICoHost';
import ChatTranslation from '../components/ChatTranslation';
import PhaseC from '../components/PhaseC';
import PhaseCExtra from '../components/PhaseCExtra';
import BrandHeader from '../components/BrandHeader';
import HostLive from '../components/HostLive';
import ViewerLive from '../components/ViewerLive';

const SELLER_ID = 'seller-demo-001';
const PRODUCT_ID = 'product-demo-001';
const LIVE_ID = 'demo-live-001';

export default function Dashboard() {
  const [health, setHealth] = useState(null);
  const [trust, setTrust] = useState(null);
  const [requests, setRequests] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [liveproofs, setLiveproofs] = useState([]);
  const [stock, setStock] = useState(null);
  const [newRequest, setNewRequest] = useState('');
  const [error, setError] = useState(null);

  const loadAll = async () => {
    setError(null);
    const results = await Promise.allSettled([
      api.health(),
      api.trust.get(SELLER_ID),
      api.askToSee.getByLive(LIVE_ID),
      api.replay.getByLive(LIVE_ID),
      api.liveproof.get(PRODUCT_ID),
      api.inventory.get(PRODUCT_ID),
    ]);
    const [h, t, r, c, lp, s] = results;
    if (h.status === 'fulfilled') setHealth(h.value);
    if (t.status === 'fulfilled') setTrust(t.value);
    if (r.status === 'fulfilled') setRequests(r.value.requests || []);
    if (c.status === 'fulfilled') setChapters(c.value.chapters || []);
    if (lp.status === 'fulfilled') setLiveproofs(lp.value.evidence || []);
    if (s.status === 'fulfilled') setStock(s.value);
  };

  useEffect(() => {
    loadAll();
    socket.emit('join_live', LIVE_ID);
    socket.on('ask_to_see:new', (row) => setRequests((prev) => [row, ...prev.filter((x) => x.id !== row.id)]));
    socket.on('ask_to_see:voted', (row) => setRequests((prev) => prev.map((x) => (x.id === row.id ? row : x))));
    socket.on('inventory:updated', (row) => { if (row.id === PRODUCT_ID) setStock(row); });
    socket.on('liveproof:requested', (row) => { if (row.product_id === PRODUCT_ID) setLiveproofs((prev) => [row, ...prev.filter((x) => x.id !== row.id)]); });
    socket.on('liveproof:verified', (row) => { if (row.product_id === PRODUCT_ID) setLiveproofs((prev) => prev.map((x) => (x.id === row.id ? row : x))); });
    return () => {
      socket.off('ask_to_see:new'); socket.off('ask_to_see:voted');
      socket.off('inventory:updated'); socket.off('liveproof:requested'); socket.off('liveproof:verified');
    };
  }, []);

  const submitAsk = async () => {
    if (!newRequest.trim()) return;
    await api.askToSee.create({ live_id: LIVE_ID, request_text: newRequest, requester_name: 'Mteja' });
    setNewRequest('');
  };
  const voteAsk = async (id) => { await api.askToSee.vote(id); };
  const updateStock = async (status) => { await api.inventory.update(PRODUCT_ID, { stock_status: status }); };

  return (
    <>
      <BrandHeader />
      <div style={{ padding: 20, fontFamily: 'system-ui', maxWidth: 900, margin: '0 auto' }}>
      <h1>ANGAZA — Phase A/B/C Dashboard</h1>
      {error && <p style={{ color: 'red' }}>❌ Error: {error}</p>}
      {stock && <LivePlayer product={stock} trust={trust} />}
      {stock && <AICoHost product={stock} />}
      <ChatTranslation />
      <PhaseC />
      <PhaseCExtra />
      <HostLive liveId={LIVE_ID} />
      <ViewerLive liveId={LIVE_ID} />

      {health && (
        <div style={{ background: '#e8f5e9', padding: 10, borderRadius: 8, marginTop: 20 }}>
          ✅ Backend: {health.service} — Phase {health.phase}
        </div>
      )}
      {trust && (
        <section style={{ marginTop: 20, padding: 15, border: '1px solid #ccc', borderRadius: 8 }}>
          <h2>Trust Score</h2>
          <p><strong>{trust.name}</strong> — Alama: <strong>{trust.trust_score}/100</strong></p>
        </section>
      )}
      {stock && (
        <section style={{ marginTop: 20, padding: 15, border: '1px solid #ccc', borderRadius: 8 }}>
          <h2>Inventory Truth</h2>
          <p><strong>{stock.name}</strong> — Hali: <strong>{stock.stock_status}</strong></p>
          <button onClick={() => updateStock('available')} style={{ marginRight: 5 }}>Available</button>
          <button onClick={() => updateStock('low')} style={{ marginRight: 5 }}>Low</button>
          <button onClick={() => updateStock('out')} style={{ marginRight: 5 }}>Out</button>
        </section>
      )}
      <section style={{ marginTop: 20, padding: 15, border: '1px solid #ccc', borderRadius: 8 }}>
        <h2>Ask-to-See (Live: {LIVE_ID})</h2>
        <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
          <input value={newRequest} onChange={(e) => setNewRequest(e.target.value)} placeholder="Onyesha bei / Geuza bidhaa..." style={{ flex: 1, padding: 8 }} />
          <button onClick={submitAsk} style={{ padding: '8px 16px' }}>Tuma</button>
        </div>
        <ul>
          {requests.map((r) => (
            <li key={r.id}><strong>{r.request_text}</strong> — {r.votes} votes <button onClick={() => voteAsk(r.id)}>+1</button></li>
          ))}
        </ul>
      </section>
      </div>
    </>
  );
}
