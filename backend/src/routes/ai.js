const express = require('express');
const router = express.Router();

// Simple rule-based fallback + optional OpenAI/OpenRouter if API key exists
async function callAI(prompt, systemPrompt = '') {
  const apiKey = process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return null; // fallback itatumika
  }
  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'openai/gpt-4o-mini',
        messages: [
          ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
          { role: 'user', content: prompt }
        ],
        max_tokens: 200,
      }),
    });
    const data = await res.json();
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch (e) {
    console.error('AI error:', e.message);
    return null;
  }
}

// POST /api/ai/co-host — AI msaidizi wa muuzaji
router.post('/co-host', async (req, res) => {
  const { question, product_name, price, stock_status, language = 'sw' } = req.body;
  if (!question) return res.status(400).json({ error: 'question required' });

  const sys = `Wewe ni AI Co-Host wa Angaza live shopping. Jibu kwa ufupi kwa lugha ya ${language}. Bidhaa: ${product_name || 'haijulikani'}, Bei: ${price || 'haijulikani'}, Stock: ${stock_status || 'haijulikani'}.`;
  let answer = await callAI(question, sys);

  if (!answer) {
    // Fallback ya kanuni (bila API key)
    const q = question.toLowerCase();
    if (q.includes('bei') || q.includes('price')) {
      answer = `Bei ya ${product_name || 'bidhaa hii'} ni TSh ${Number(price || 0).toLocaleString()}.`;
    } else if (q.includes('stock') || q.includes('ipo') || q.includes('patikana')) {
      answer = `Hali ya stock: ${stock_status || 'unverified'}.`;
    } else if (q.includes('size') || q.includes('ukubwa')) {
      answer = `Tafadhali angalia maelezo ya bidhaa au omba Ask-to-See ili muuzaji aonyeshe ukubwa live.`;
    } else {
      answer = `Asante kwa swali lako kuhusu ${product_name || 'bidhaa'}. Muuzaji atakujibu hivi karibuni.`;
    }
  }

  res.json({ answer, source: apiKey ? 'ai' : 'fallback' });
});

// POST /api/ai/translate — tafsiri ya mazungumzo
router.post('/translate', async (req, res) => {
  const { text, from = 'sw', to = 'en' } = req.body;
  if (!text) return res.status(400).json({ error: 'text required' });

  const prompt = `Translate from ${from} to ${to}: ${text}`;
  let translated = await callAI(prompt, 'You are a translator. Reply with translation only.');

  if (!translated) {
    // Kamusi ndogo ya majaribio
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

  res.json({ translated, from, to, source: process.env.OPENROUTER_API_KEY ? 'ai' : 'fallback' });
});

// POST /api/ai/seller-insights — Seller Intelligence (Phase B)
router.post('/seller-insights', async (req, res) => {
  const { questions = [], orders = 0, viewers = 0 } = req.body;
  const topQuestions = questions.slice(0, 3);
  const summary = `Watazamaji ${viewers}, oda ${orders}. Maswali makuu: ${topQuestions.join('; ') || 'hakuna'}. Pendekezo: jibu maswali haya mapema kwenye live ijayo na weka bei wazi.`;
  res.json({ summary, top_questions: topQuestions });
});

module.exports = router;
