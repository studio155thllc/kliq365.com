/**
 * POST /api/ai/suggest-bio
 * Body: { name?, username?, currentBio? }
 * Returns: { suggestion: string }
 *
 * Uses OpenAI when OPENAI_API_KEY is set; otherwise returns template-based suggestion.
 */
export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const { name = '', username = '', currentBio = '' } = body;

    const apiKey = process.env.OPENAI_API_KEY;

    if (apiKey) {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: 'Generate a short, engaging 1–2 sentence bio for a social media profile. Be professional yet personable. No hashtags unless requested.',
            },
            {
              role: 'user',
              content: `Create a bio for ${name || 'a user'}${username ? ` (@${username})` : ''}.${currentBio ? ` Current bio: "${currentBio}" - improve or refine it.` : ''}`,
            },
          ],
          max_tokens: 80,
        }),
      });

      const data = await resp.json();
      const suggestion = data?.choices?.[0]?.message?.content?.trim();

      if (suggestion) {
        return res.status(200).json({ suggestion });
      }
    }

    // Fallback: template-based suggestion
    const fallbacks = [
      `Creating content that inspires ✨`,
      `Building community one post at a time 🌟`,
      `${name || 'Creator'} on KLIQ365 – connecting with the world 🚀`,
      `Passionate about creativity & connection 💜`,
    ];
    const suggestion = fallbacks[Math.floor(Math.random() * fallbacks.length)];
    return res.status(200).json({ suggestion });
  } catch (err) {
    console.error('AI suggest-bio error:', err);
    return res.status(500).json({
      error: 'Suggestion failed',
      message: err.message || 'Unknown error',
    });
  }
}
