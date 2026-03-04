/**
 * POST /api/ai/enhance-image
 * Body: { imageUrl: string, type?: 'avatar' | 'cover' | string }
 * Returns: { url: string }
 *
 * When AI_IMAGE_ENHANCE_URL and AI_IMAGE_ENHANCE_API_KEY are set, this function
 * will proxy to that external service. Otherwise it returns the original URL so
 * the UI flow still works without breaking.
 */
export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const { imageUrl, type = 'avatar' } = body;

    if (!imageUrl || typeof imageUrl !== 'string') {
      return res.status(400).json({ error: 'imageUrl is required' });
    }

    const serviceUrl = process.env.AI_IMAGE_ENHANCE_URL;
    const apiKey = process.env.AI_IMAGE_ENHANCE_API_KEY;

    if (serviceUrl && apiKey) {
      const resp = await fetch(serviceUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ imageUrl, type }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        console.error('AI enhance-image error:', resp.status, err);
      } else {
        const data = await resp.json().catch(() => null);
        if (data?.url && typeof data.url === 'string') {
          return res.status(200).json({ url: data.url });
        }
      }
    }

    // Fallback: return original URL unchanged so the app continues to work.
    return res.status(200).json({ url: imageUrl });
  } catch (err) {
    console.error('AI enhance-image exception:', err);
    return res.status(500).json({
      error: 'Image enhancement failed',
      message: err.message || 'Unknown error',
    });
  }
}

