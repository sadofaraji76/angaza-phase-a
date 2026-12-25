const express = require('express');
const router = express.Router();

async function callOpenRouter(prompt, systemPrompt = '', maxTokens = 200) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return null;

  const model = process.env.AI_MODEL || 'meta-llama/llama-3.1-8b-instruct:free';

  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://sadofaraji76.github.io/angaza/',
        'X-Title': 'Angaza Live Commerce',
      },
      body: JSON.stringify({
        model,
        messages: [
          ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
          { role: 'user', content: prompt }
        ],
        max_tokens: maxTokens,
        temperature: 0.3,
      }),
    });

    const text = await res.text();
    if (!res.ok) {
      console.error('OpenRouter status:', res.status, text.slice(0, 300));
      return null;
    }
    const data = JSON.parse(text);
    return data?.choices?.[0]?.message?.content?.trim() || null;
  } catch (e) {
    console.error('OpenRouter error:', e.message);
    return null;
  }
}

// 1. AI CO-HOST
router.post('/co-host', async (req, res) => {
  const { question, product_name, price, stock_status, language = 'sw' } = req.body || {};
  if (!question) return res.status(400).json({ error: 'question required' });

  const langName = language === 'zh' ? 'Kichina (中文)' : language === 'en' ? 'Kiingereza' : 'Kiswahili';
  const sys = `Wewe ni Angaza AI Co-Host, msaidizi wa live shopping.
Jibu kwa ufupi na kwa urafiki kwa lugha ya ${langName}.
Bidhaa: ${product_name || 'haijulikani'}. Bei: ${price ? 'TSh ' + Number(price).toLocaleString() : 'haijulikani'}. Stock: ${stock_status || 'unverified'}.
Usibuni bei au stock isiyojulikana.`;

  let answer = await callOpenRouter(question, sys, 150);
  const source = answer ? 'ai' : 'fallback';

  if (!answer) {
    const q = question.toLowerCase();
    if (q.includes('bei') || q.includes('price') || q.includes('多少钱') || q.includes('价格')) {
      answer = `Bei ya ${product_name || 'bidhaa hii'} ni TSh ${Number(price || 0).toLocaleString()}.`;
    } else if (q.includes('stock') || q.includes('ipo') || q.includes('patikana') || q.includes('库存') || q.includes('有货')) {
      answer = `Hali ya stock: ${stock_status || 'unverified'}.`;
    } else {
      answer = `Asante kwa swali lako kuhusu ${product_name || 'bidhaa'}. Muuzaji atakujibu hivi karibuni.`;
    }
  }

  res.json({ answer, source });
});

// 2. CHAT TRANSLATION
router.post('/translate', async (req, res) => {
  const { text, from = 'sw', to = 'en' } = req.body || {};
  if (!text) return res.status(400).json({ error: 'text required' });

  const map = { sw: 'Kiswahili', en: 'English', zh: '中文 (Chinese)' };
  const prompt = `Translate this text from ${map[from] || from} to ${map[to] || to}. Reply with the translation only, no explanations:\n\n${text}`;
  let translated = await callOpenRouter(prompt, 'You are a professional translator specializing in commerce and live shopping.', 150);
  const source = translated ? 'ai' : 'fallback';

  if (!translated) {
    // Fallback rahisi kama AI haipatikani
    translated = text;
  }

  res.json({ translated, from, to, source });
});

// 3. SELLER INSIGHTS
router.post('/seller-insights', async (req, res) => {
  const { questions = [], orders = 0, viewers = 0 } = req.body || {};
  const sys = 'Wewe ni mchambuzi wa biashara ya live shopping. Toa muhtasari mfupi na mapendekezo kwa muuzaji.';
  const prompt = `Watazamaji: ${viewers}, Oda: ${orders}. Maswali ya wateja: ${questions.join(' | ') || 'hakuna'}.`;
  let summary = await callOpenRouter(prompt, sys, 200);
  if (!summary) summary = `Watazamaji ${viewers}, oda ${orders}. Jibu maswali ya wateja mapema kwenye live ijayo.`;
  res.json({ summary, top_questions: questions.slice(0, 3) });
});

module.exports = router;
