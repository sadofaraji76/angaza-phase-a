import { useState } from 'react';
import { api } from '../api/client';

export default function PhaseC() {
  // Cross-Border
  const [cny, setCny] = useState('100');
  const [weight, setWeight] = useState('2');
  const [quote, setQuote] = useState(null);

  // Global Room
  const [room, setRoom] = useState(null);
  const [roomTitle, setRoomTitle] = useState('Guangzhou to Dar Live');
  const [participant, setParticipant] = useState('Mteja wa Dar');
  const [lang, setLang] = useState('sw');
  const [joinResult, setJoinResult] = useState(null);

  // Co-Seller
  const [creatorName, setCreatorName] = useState('Creator Demo');
  const [commission, setCommission] = useState('10');
  const [coSeller, setCoSeller] = useState(null);
  const [coSellers, setCoSellers] = useState([]);
  const [saleAmount, setSaleAmount] = useState('50000');
  const [saleResult, setSaleResult] = useState(null);

  const [error, setError] = useState('');

  const getQuote = async () => {
    setError('');
    try {
      const res = await api.phaseC.crossBorderQuote({
        product_id: 'product-demo-001',
        price_cny: Number(cny),
        weight_kg: Number(weight),
      });
      setQuote(res);
    } catch (e) {
      setError(e.message);
    }
  };

  const createRoom = async () => {
    setError('');
    try {
      const res = await api.phaseC.createRoom({
        live_id: 'demo-live-001',
        title: roomTitle,
        host_seller_id: 'seller-demo-001',
      });
      setRoom(res);
    } catch (e) {
      setError(e.message);
    }
  };

  const joinRoom = async () => {
    if (!room) return;
    setError('');
    try {
      const res = await api.phaseC.joinRoom(room.id, {
        participant_name: participant,
        language: lang,
      });
      setJoinResult(res);
    } catch (e) {
      setError(e.message);
    }
  };

  const addCoSeller = async () => {
    setError('');
    try {
      const res = await api.phaseC.addCoSeller({
        seller_id: 'seller-demo-001',
        creator_name: creatorName,
        commission_rate: Number(commission),
      });
      setCoSeller(res);
      loadCoSellers();
    } catch (e) {
      setError(e.message);
    }
  };

  const loadCoSellers = async () => {
    try {
      const res = await api.phaseC.getCoSellers('seller-demo-001');
      setCoSellers(res.co_sellers || []);
    } catch (e) {}
  };

  const recordSale = async () => {
    if (!coSeller) return;
    setError('');
    try {
      const res = await api.phaseC.recordCoSellerSale(coSeller.id, {
        amount: Number(saleAmount),
        product_id: 'product-demo-001',
      });
      setSaleResult(res);
      loadCoSellers();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <section style={{ marginTop: 20, padding: 15, border: '2px solid #0057B8', borderRadius: 8, background: '#f4f8ff' }}>
      <h2>🌍 Phase C — International Expansion</h2>
      {error && <p style={{ color: 'red' }}>❌ {error}</p>}

      {/* 1. CROSS-BORDER BRIDGE */}
      <div style={{ padding: 12, background: '#fff', borderRadius: 8, marginBottom: 15 }}>
        <h3>🚢 Cross-Border Live Bridge (China → Tanzania)</h3>
        <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
          <input value={cny} onChange={(e) => setCny(e.target.value)} placeholder="Bei CNY" style={{ padding: 8, width: 120 }} />
          <input value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="Uzito kg" style={{ padding: 8, width: 120 }} />
          <button onClick={getQuote} style={{ padding: '8px 16px', background: '#0057B8', color: '#fff', border: 'none', borderRadius: 6 }}>
            Kokotoa Makadirio
          </button>
        </div>
        {quote && (
          <div style={{ background: '#e8f5e9', padding: 10, borderRadius: 6, fontSize: 13 }}>
            <p style={{ margin: '4px 0' }}>Bei CNY: <strong>{quote.price_cny}</strong></p>
            <p style={{ margin: '4px 0' }}>Bei TZS: <strong>TSh {quote.price_tzs?.toLocaleString()}</strong></p>
            <p style={{ margin: '4px 0' }}>Usafirishaji (makadirio): <strong>TSh {quote.shipping_estimate_tzs?.toLocaleString()}</strong></p>
            <p style={{ margin: '4px 0' }}>Jumla: <strong>TSh {quote.total_estimate_tzs?.toLocaleString()}</strong></p>
            <p style={{ margin: '4px 0', fontSize: 11, color: '#666' }}>{quote.assumptions}</p>
          </div>
        )}
      </div>

      {/* 2. GLOBAL ROOMS */}
      <div style={{ padding: 12, background: '#fff', borderRadius: 8, marginBottom: 15 }}>
        <h3>🌐 Global Live Shopping Rooms</h3>
        <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
          <input value={roomTitle} onChange={(e) => setRoomTitle(e.target.value)} placeholder="Jina la chumba" style={{ padding: 8, flex: 1 }} />
          <button onClick={createRoom} style={{ padding: '8px 16px', background: '#0057B8', color: '#fff', border: 'none', borderRadius: 6 }}>
            Unda Chumba
          </button>
        </div>
        {room && (
          <div style={{ background: '#e3f2fd', padding: 10, borderRadius: 6 }}>
            <p>Chumba: <strong>{room.title}</strong> (ID: {room.id})</p>
            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              <input value={participant} onChange={(e) => setParticipant(e.target.value)} placeholder="Jina lako" style={{ padding: 8, flex: 1 }} />
              <select value={lang} onChange={(e) => setLang(e.target.value)} style={{ padding: 8 }}>
                <option value="sw">Kiswahili</option>
                <option value="en">English</option>
                <option value="zh">中文</option>
              </select>
              <button onClick={joinRoom} style={{ padding: '8px 16px', background: '#1a7f37', color: '#fff', border: 'none', borderRadius: 6 }}>
                Jiunge
              </button>
            </div>
            {joinResult && (
              <p style={{ marginTop: 8 }}>✅ Umejiunga! Watu walio kwenye chumba: <strong>{joinResult.participants_count}</strong></p>
            )}
          </div>
        )}
      </div>

      {/* 3. CO-SELLER NETWORK */}
      <div style={{ padding: 12, background: '#fff', borderRadius: 8 }}>
        <h3>🤝 Co-Seller & Creator Network</h3>
        <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
          <input value={creatorName} onChange={(e) => setCreatorName(e.target.value)} placeholder="Jina la Creator" style={{ padding: 8, flex: 1 }} />
          <input value={commission} onChange={(e) => setCommission(e.target.value)} placeholder="Kamisheni %" style={{ padding: 8, width: 100 }} />
          <button onClick={addCoSeller} style={{ padding: '8px 16px', background: '#0057B8', color: '#fff', border: 'none', borderRadius: 6 }}>
            Ongeza Creator
          </button>
          <button onClick={loadCoSellers} style={{ padding: '8px 16px', background: '#555', color: '#fff', border: 'none', borderRadius: 6 }}>
            Angalia Wote
          </button>
        </div>
        {coSeller && (
          <div style={{ background: '#fff3cd', padding: 10, borderRadius: 6, marginBottom: 8 }}>
            <p>✅ Creator <strong>{coSeller.creator_name}</strong> ameongezwa (Kamisheni: {coSeller.commission_rate}%)</p>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <input value={saleAmount} onChange={(e) => setSaleAmount(e.target.value)} placeholder="Kiasi cha Mauzo (TSh)" style={{ padding: 8, flex: 1 }} />
              <button onClick={recordSale} style={{ padding: '8px 16px', background: '#1a7f37', color: '#fff', border: 'none', borderRadius: 6 }}>
                Rekodi Mauzo
              </button>
            </div>
            {saleResult && (
              <p style={{ marginTop: 8 }}>💰 Jumla ya mauzo ya creator: <strong>TSh {saleResult.total_sales?.toLocaleString()}</strong></p>
            )}
          </div>
        )}
        {coSellers.length > 0 && (
          <ul style={{ paddingLeft: 20 }}>
            {coSellers.map((c) => (
              <li key={c.id}>
                <strong>{c.creator_name}</strong> — Kamisheni {c.commission_rate}% — Mauzo: TSh {Number(c.total_sales || 0).toLocaleString()}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
