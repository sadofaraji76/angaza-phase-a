const express = require('express');
const router = express.Router();

// Kamusi ya maneno ya live shopping (Kiswahili <-> English)
const DICT_SW_EN = {
  'bei': 'price', 'nguo': 'clothes', 'viatu': 'shoes', 'bidhaa': 'product',
  'onyesha': 'show', 'nionyeshe': 'show me', 'unionyeshe': 'show me',
  'geuza': 'turn', 'nyuma': 'back', 'ukubwa': 'size', 'ubora': 'quality',
  'stock': 'stock', 'ipo': 'is it available', 'patikana': 'available',
  'nitalipa': 'i will pay', 'vipi': 'how', 'ngapi': 'how much',
  'wapi': 'where', 'lini': 'when', 'asante': 'thank you', 'tafadhali': 'please',
  'nataka': 'i want', 'ninahitaji': 'i need', 'nitapata': 'will i get',
  'niambie': 'tell me', 'niletee': 'bring me', 'naweza': 'can i',
  'je': '', 'na': 'and', 'kwa': 'for', 'ya': 'of', 'za': 'of', 'wa': 'of',
  'hii': 'this', 'hiyo': 'that', 'hizo': 'those', 'hizi': 'these',
  'nzuri': 'good', 'bora': 'best', 'rahisi': 'cheap', 'ghali': 'expensive',
  'nyekundu': 'red', 'bluu': 'blue', 'nyeusi': 'black', 'nyeupe': 'white',
  'kijani': 'green', 'njano': 'yellow', 'rangi': 'color', 'pesa': 'money',
  'malipo': 'payment', 'usafirishaji': 'shipping', 'usafiri': 'delivery',
  'duka': 'shop', 'maduka': 'shops', 'muuzaji': 'seller', 'mteja': 'customer',
  'oda': 'order', 'agiza': 'order', 'nunua': 'buy', 'uza': 'sell', 'live': 'live',
  'sasa': 'now', 'leo': 'today', 'kesho': 'tomorrow', 'saa': 'time',
  'asubuhi': 'morning', 'jioni': 'evening', 'usiku': 'night',
  'bei ya': 'price of', 'gani': 'which', 'kiasi': 'amount', 'kiasi gani': 'how much',
};

function fallbackTranslate(text, from, to) {
  const lower = text.toLowerCase();
  if (from === 'sw' && to === 'en') {
    let translated = lower
      .replace(/[?]/g, '')
      .split(/\s+/)
      .map(w => DICT_SW_EN[w] !== undefined ? DICT_SW_EN[w] : w)
      .filter(Boolean)
      .join(' ')
      .trim();
    if (translated) translated = translated.charAt(0).toUpperCase() + translated.slice(1) + '?';
    return translated || text;
  }
  // en -> sw rahisi
  const reverse = {};
  for (const [k, v] of Object.entries(DICT_SW_EN)) reverse[v.toLowerCase()] = k;
  return lower.split(/\s+/).map(w => reverse[w] || w).join(' ');
}

async function callOpenRouter(prompt, systemPrompt = '') {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return null;
  const model = process.env.AI_MODEL || 'meta-llama/llama-3.1-8b-instruct:free';
  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://sadofaraji76.github.io',
        'X-Title': 'Angaza Phase B',
      },
      body: JSON.stringify({
        model,
        messages: [
          ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
          { role: 'user', content: prompt }
        ],
        max_tokens: 150,
      }),
    });
    const text = await res.text();
    if (!res.ok) return null;
    const data = JSON.parse(text);
    return data?.choices?.[0]?.message?.content?.trim() || null;
  } catch (e) {
    return null;
  }
}

router.post('/co-host', async (req, res) => {
  try {
    const { question, product_name, price, stock_status, language = 'sw' } = req.body || {};
    if (!question) return res.status(400).json({ error: 'question required' });
    const sys = `Wewe ni AI Co-Host wa Angaza live shopping. Jibu kwa ufupi kwa lugha ya ${language}. Bidhaa: ${product_name || 'haijulikani'}, Bei: ${price || 'haijulikani'}, Stock: ${stock_status || 'haijulikani'}.`;
    let answer = await callOpenRouter(question, sys);
    const source = answer ? 'ai' : 'fallback';
    if (!answer) {
      const q = question.toLowerCase();
      if (q.includes('bei') || q.includes('price')) answer = `Bei ya ${product_name || 'bidhaa hii'} ni TSh ${Number(price || 0).toLocaleString()}.`;
      else if (q.includes('stock') || q.includes('ipo') || q.includes('patikana')) answer = `Hali ya stock: ${stock_status || 'unverified'}.`;
      else if (q.includes('size') || q.includes('ukubwa')) answer = `Tafadhali omba Ask-to-See ili muuzaji aonyeshe ukubwa live.`;
      else answer = `Asante kwa swali lako kuhusu ${product_name || 'bidhaa'}. Muuzaji atakujibu hivi karibuni.`;
    }
    res.json({ answer, source });
  } catch (e) {
    res.json({ answer: 'Samahani, kuna hitilafu ndogo. Jaribu tena.', source: 'error' });
  }
});

router.post('/translate', async (req, res) => {
  try {
    const { text, from = 'sw', to = 'en' } = req.body || {};
    if (!text) return res.status(400).json({ error: 'text required' });
    let translated = await callOpenRouter(
      `Translate from ${from} to ${to}: ${text}`,
      'You are a translator. Reply with translation only.'
    );
    const source = translated ? 'ai' : 'fallback';
    if (!translated) translated = fallbackTranslate(text, from, to);
    res.json({ translated, from, to, source });
  } catch (e) {
    res.json({ translated: text, from, to, source: 'error' });
  }
});

router.post('/seller-insights', async (req, res) => {
  try {
    const { questions = [], orders = 0, viewers = 0 } = req.body || {};
    const topQuestions = questions.slice(0, 3);
    const summary = `Watazamaji ${viewers}, oda ${orders}. Maswali makuu: ${topQuestions.join('; ') || 'hakuna'}.`;
    res.json({ summary, top_questions: topQuestions });
  } catch (e) {
    res.json({ summary: 'Hakuna data.', top_questions: [] });
  }
});

module.exports = router;
