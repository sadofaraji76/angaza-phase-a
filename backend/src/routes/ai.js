const express = require('express');
const router = express.Router();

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
    let data;
    try { data = JSON.parse(text); } catch { data = null; }

    if (!res.ok) {
      console.error('OpenRouter error', res.status, text.slice(0, 200));
      return null;
    }

    return data?.choices?.[0]?.message?.content?.trim() || null;
  } catch (e) {
    console.error('OpenRouter fetch failed:', e.message);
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
      if (q.includes('bei') || q.includes('price')) {
        answer = `Bei ya ${product_name || 'bidhaa hii'} ni TSh ${Number(price || 0).toLocaleString()}.`;
      } else if (q.includes('stock') || q.includes('ipo') || q.includes('patikana')) {
        answer = `Hali ya stock: ${stock_status || 'unverified'}.`;
      } else if (q.includes('size') || q.includes('ukubwa')) {
        answer = `Tafadhali omba Ask-to-See ili muuzaji aonyeshe ukubwa live.`;
      } else {
        answer = `Asante kwa swali lako kuhusu ${product_name || 'bidhaa'}. Muuzaji atakujibu hivi karibuni.`;
      }
    }

    res.json({ answer, source });
  } catch (e) {
    console.error('co-host error:', e);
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

    if (!translated) {
      const dict = {
        'onyesha bei': 'show price',
        'geuza bidhaa': 'turn the product',
        'onyesha nyuma': 'show the back',
        'jaribu ukubwa': 'try the size',
        'ipo stock?': 'is it in stock?',
        'asante': 'thank you',
      };
      const key = text.toLowerCase().trim();
      translated = dict[key] || `[${from}->${to}] ${text}`;
    }

    res.json({ translated, from, to, source });
  } catch (e) {
    console.error('translate error:', e);
    res.json({ translated: text, from, to, source: 'error' });
  }
});

router.post('/seller-insights', async (req, res) => {
  try {
    const { questions = [], orders = 0, viewers = 0 } = req.body || {};
    const topQuestions = questions.slice(0, 3);
    const summary = `Watazamaji ${viewers}, oda ${orders}. Maswali makuu: ${topQuestions.join('; ') || 'hakuna'}. Pendekezo: jibu maswali haya mapema kwenye live ijayo na weka bei wazi.`;
    res.json({ summary, top_questions: topQuestions });
  } catch (e) {
    res.json({ summary: 'Hakuna data ya kutosha.', top_questions: [] });
  }
});

module.exports = router;
