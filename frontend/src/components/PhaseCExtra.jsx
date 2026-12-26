import { useState } from 'react';
import { api } from '../api/client';

export default function PhaseCExtra() {
  // Smart Discovery
  const [query, setQuery] = useState('Samsung');
  const [budget, setBudget] = useState('500000');
  const [recommendations, setRecommendations] = useState([]);
  const [discError, setDiscError] = useState('');

  // Virtual Walk-In
  const [walkinMsg, setWalkinMsg] = useState('Nionyeshe friji za lita 300');
  const [walkinResult, setWalkinResult] = useState(null);
  const [walkinError, setWalkinError] = useState('');

  const searchDiscovery = async () => {
    setDiscError('');
    try {
      const res = await fetch('https://angaza-phase-a-api.onrender.com/api/phase-c/discovery/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, budget_max: Number(budget), language: 'sw' }),
      }).then(r => r.json());
      setRecommendations(res.recommendations || []);
    } catch (e) {
      setDiscError(e.message);
    }
  };

  const sendWalkin = async () => {
    setWalkinError('');
    try {
      const res = await fetch('https://angaza-phase-a-api.onrender.com/api/phase-c/walkin/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seller_id: 'seller-demo-001',
          product_id: 'product-demo-001',
          customer_name: 'Mteja',
          message: walkinMsg,
        }),
      }).then(r => r.json());
      setWalkinResult(res);
    } catch (e) {
      setWalkinError(e.message);
    }
  };

  return (
    <section style={{ marginTop: 20, padding: 15, border: '2px solid #7C3AED', borderRadius: 8, background: '#faf5ff' }}>
      <h2>🔍 Phase C — Smart Discovery & Virtual Walk-In</h2>

      {/* Smart Discovery */}
      <div style={{ padding: 12, background: '#fff', borderRadius: 8, marginBottom: 15 }}>
        <h3>🔍 Smart Discovery (AI Recommendations)</h3>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tafuta bidhaa..." style={{ padding: 8, flex: 1 }} />
          <input value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Bajeti max (TSh)" style={{ padding: 8, width: 140 }} />
          <button onClick={searchDiscovery} style={{ padding: '8px 16px', background: '#7C3AED', color: '#fff', border: 'none', borderRadius: 6 }}>
            Tafuta
          </button>
        </div>
        {discError && <p style={{ color: 'red' }}>{discError}</p>}
        {recommendations.length > 0 && (
          <ul style={{ marginTop: 10, paddingLeft: 20 }}>
            {recommendations.map((r) => (
              <li key={r.id}>
                <strong>{r.name}</strong> — TSh {Number(r.price).toLocaleString()} ({r.stock_status})
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Virtual Walk-In */}
      <div style={{ padding: 12, background: '#fff', borderRadius: 8 }}>
        <h3>🚶 Virtual Walk-In (Omba kuonyeshwa dukani)</h3>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input value={walkinMsg} onChange={(e) => setWalkinMsg(e.target.value)} placeholder="Nionyeshe friji..." style={{ padding: 8, flex: 1 }} />
          <button onClick={sendWalkin} style={{ padding: '8px 16px', background: '#7C3AED', color: '#fff', border: 'none', borderRadius: 6 }}>
            Omba Walk-In
          </button>
        </div>
        {walkinError && <p style={{ color: 'red' }}>{walkinError}</p>}
        {walkinResult && (
          <div style={{ marginTop: 10, background: '#e8f5e9', padding: 10, borderRadius: 6 }}>
            <p>✅ {walkinResult.message}</p>
            <p style={{ fontSize: 11, color: '#666' }}>ID: {walkinResult.id}</p>
          </div>
        )}
      </div>
    </section>
  );
}
