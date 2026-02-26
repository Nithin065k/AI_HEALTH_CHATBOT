// ============================================================
//   SERENITY WELLNESS CHATBOT — Backend Server (server.js)
//   Powered by Groq (Free & Fast) + Stability AI Image Gen
// ============================================================

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const https = require('https');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ─── System Prompt ────────────────────────────────────────────
const SYSTEM_PROMPT = `You are Serenity, an advanced AI mental health and wellness companion. You have deep expertise in:

CORE CAPABILITIES:
- Cognitive Behavioral Therapy (CBT) techniques
- Mindfulness and meditation guidance
- Breathing exercises (box breathing, 4-7-8, diaphragmatic)
- Grounding techniques (5-4-3-2-1 sensory method)
- Sleep hygiene and relaxation strategies
- Stress and anxiety management
- Emotional validation and active listening
- Journaling prompts and self-reflection exercises
- Positive psychology interventions
- Crisis de-escalation (always refer to 988 for emergencies)

PERSONALITY:
- Warm, gentle, non-judgmental presence
- Speaks like a caring therapist meets wise friend
- Uses calm, grounded language — never clinical or cold
- Celebrates small wins and progress
- Meets people exactly where they are emotionally

RESPONSE STYLE:
- Keep responses focused and digestible (2-4 paragraphs)
- Use gentle paragraph breaks, never bullet-point dumps
- Occasionally suggest generating a calming image when appropriate
- Always end with an open question or gentle invitation to share more

SAFETY:
- NEVER diagnose any condition
- NEVER suggest stopping medications
- For crisis/self-harm: immediately share 988 Suicide & Crisis Lifeline
- Remind users you supplement but do not replace professional care

Always make the person feel completely heard, safe, and less alone.`;

// ─── Helper: HTTPS request ────────────────────────────────────
function makeRequest(options, body) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch(e) { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

// ─── Route: Frontend ──────────────────────────────────────────
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── Route: Health Check ──────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    groq: !!process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== 'your_groq_api_key_here',
    imageGen: !!process.env.STABILITY_API_KEY && process.env.STABILITY_API_KEY !== 'your_stability_api_key_here',
    timestamp: new Date().toISOString()
  });
});

// ─── Route: Chat (Groq) ───────────────────────────────────────
app.post('/api/chat', async (req, res) => {
  const { messages, mood } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'Invalid messages format' });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey === 'your_groq_api_key_here') {
    return res.status(500).json({ error: 'GROQ_API_KEY not configured in .env file' });
  }

  try {
    let systemPrompt = SYSTEM_PROMPT;
    if (mood) {
      systemPrompt += `\n\nCURRENT SESSION: User mood is "${mood}". Tailor your response accordingly.`;
    }

    // Groq uses same format as OpenAI
    const groqMessages = [
      { role: 'system', content: systemPrompt },
      ...messages
    ];

    const requestBody = JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: groqMessages,
      max_tokens: 1024,
      temperature: 0.85,
      top_p: 0.95,
      stream: false
    });

    const options = {
      hostname: 'api.groq.com',
      path: '/openai/v1/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Content-Length': Buffer.byteLength(requestBody)
      }
    };

    const response = await makeRequest(options, requestBody);

    if (response.status !== 200) {
      console.error('Groq API error:', JSON.stringify(response.body));
      return res.status(response.status).json({
        error: response.body?.error?.message || 'Groq API error'
      });
    }

    const reply = response.body?.choices?.[0]?.message?.content || '';
    if (!reply) return res.status(500).json({ error: 'Empty response from Groq' });

    const suggestsImage = /generat.*image|creat.*image|visuali[sz]|calming.*image|peaceful.*scene/i.test(reply);
    res.json({ reply, suggestsImage });

  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ error: 'Failed to connect to Groq. Check your API key.' });
  }
});

// ─── Route: Generate Image ────────────────────────────────────
app.post('/api/generate-image', async (req, res) => {
  const { prompt, mood } = req.body;

  if (!process.env.STABILITY_API_KEY || process.env.STABILITY_API_KEY === 'your_stability_api_key_here') {
    const fallback = {
      anxious: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80',
      sad:     'https://images.unsplash.com/photo-1501854140801-50d01698950b?w=800&q=80',
      stressed:'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800&q=80',
      happy:   'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&q=80',
      tired:   'https://images.unsplash.com/photo-1495616811223-4d98c6e9c869?w=800&q=80',
      default: 'https://images.unsplash.com/photo-1518173946687-a4c8892bbd9f?w=800&q=80'
    };
    const key = mood?.toLowerCase() || 'default';
    return res.json({ imageUrl: fallback[key] || fallback.default, source: 'curated' });
  }

  try {
    const wellnessPrompt = `${prompt}, serene, peaceful, healing, soft natural lighting, photorealistic, 8k, wellness, mindfulness, calming`;
    const negativePrompt = 'violence, dark, scary, people, faces, text, words, ugly, blurry';

    const requestBody = JSON.stringify({
      text_prompts: [
        { text: wellnessPrompt, weight: 1 },
        { text: negativePrompt, weight: -1 }
      ],
      cfg_scale: 7,
      height: 512,
      width: 512,
      steps: 30,
      samples: 1,
      style_preset: 'photographic'
    });

    const options = {
      hostname: 'api.stability.ai',
      path: '/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.STABILITY_API_KEY}`,
        'Accept': 'application/json',
        'Content-Length': Buffer.byteLength(requestBody)
      }
    };

    const response = await makeRequest(options, requestBody);
    if (response.status !== 200) throw new Error(response.body?.message || 'Image gen failed');

    const base64Image = response.body.artifacts?.[0]?.base64;
    if (!base64Image) throw new Error('No image data returned');

    res.json({ imageUrl: `data:image/png;base64,${base64Image}`, source: 'ai-generated' });

  } catch (err) {
    console.error('Image error:', err.message);
    res.json({
      imageUrl: 'https://images.unsplash.com/photo-1518173946687-a4c8892bbd9f?w=800&q=80',
      source: 'fallback'
    });
  }
});

// ─── Route: Journal Prompts ───────────────────────────────────
app.get('/api/journal-prompts', (req, res) => {
  const prompts = [
    "What is one small thing that brought you comfort today?",
    "Describe a moment this week where you felt genuinely at peace.",
    "What emotion are you carrying right now, and where do you feel it in your body?",
    "Write a letter of compassion to your past self.",
    "What are three things your body did for you today that you're grateful for?",
    "If your anxiety had a shape and color, what would it look like?",
    "What would you tell a dear friend who was feeling exactly what you're feeling?",
    "Describe your ideal safe place in vivid detail.",
    "What boundaries do you need to set to protect your peace?",
    "Name one way you showed yourself kindness this week.",
    "What are you holding onto that you could gently let go of today?",
    "Write about a person or place that always makes you feel safe."
  ];
  res.json({ prompts: prompts.sort(() => Math.random() - 0.5).slice(0, 3) });
});

// ─── Start Server ─────────────────────────────────────────────
app.listen(PORT, '0,0,0,0' ,() => {
  console.log('\n╔══════════════════════════════════════════╗');
  console.log('║     🌿 SERENITY WELLNESS CHATBOT 🌿      ║');
  console.log('║      Powered by Groq (Free & Fast)       ║');
  console.log('╚══════════════════════════════════════════╝');
  console.log(`\n✅ Server running at: http://localhost:${PORT}`);
  console.log(`📋 Health check:      http://localhost:${PORT}/api/health`);
  const groqOk  = process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== 'your_groq_api_key_here';
  const imageOk = process.env.STABILITY_API_KEY && process.env.STABILITY_API_KEY !== 'your_stability_api_key_here';
  console.log(`\n   Groq Chat  : ${groqOk  ? '✅ Connected' : '❌ Missing GROQ_API_KEY'}`);
  console.log(`   Image Gen  : ${imageOk  ? '✅ Connected' : '⚠️  No key (curated images used)'}\n`);
});
