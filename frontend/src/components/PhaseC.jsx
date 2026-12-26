import { useState } from 'react';
import { api } from '../api/client';

export default function PhaseC() {
  const [cny, setCny] = useState('100');
  const [weight, setWeight] = useState('2');
  const [quote, setQuote] = useState(null);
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

  return (
    <section style={{ marginTop: 20, padding: 15, border: '2px solid #0057B8', borderRadius: 8, background: '#f4f8ff' }}>
      <h2>🌍 Phase C — International Expansion</h2>
      {error && <p style={{ color: 'red' }}>❌ {error}</p>}

      <div style={{ padding: 12, background: '#fff', borderRadius: 8 }}>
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
            <p>Bei CNY: <strong>{quote.price_cny}</strong></p>
            <p>Bei TZS: <strong>TSh {quote.price_tzs?.toLocaleString()}</strong></p>
            <p>Usafirishaji: <strong>TSh {quote.shipping_estimate_tzs?.toLocaleString()}</strong></p>
            <p>Jumla: <strong>TSh {quote.total_estimate_tzs?.toLocaleString()}</strong></p>
            <p style={{ fontSize: 11, color: '#666' }}>{quote.assumptions}</p>
          </div>
        )}
      </div>
    </section>
  );
}
