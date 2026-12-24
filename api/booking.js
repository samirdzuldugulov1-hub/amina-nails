const worker = 'https://dark-fog-77d8amina-nails-requests.samirdzuldugulov1.workers.dev';

// Keep the Telegram integration in the existing Cloudflare Worker.
module.exports = async function booking(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const fail = status => res.status(status).json({ ok: false });
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return fail(405);
  }
  if (req.headers.origin !== 'https://amina-nails.vercel.app') return fail(403);
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return fail(415);
  const b = req.body;
  if (!b || b.hp) return fail(400);
  const fields = ['service','price','date','time','name','phone','via'];
  if (!fields.every(k => typeof b[k] === 'string' && b[k].trim() &&
      b[k].length <= 120 && !/[\x00-\x1f]/.test(b[k]))) return fail(400);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time) ||
      b.phone.replace(/\D/g,'').length < 10 || b.name.trim().length < 2) return fail(400);
  const payload = Object.fromEntries(fields.map(k => [k, b[k]]));
  try {
    const response = await fetch(worker, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, hp: '' }), redirect: 'error',
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) return fail(response.status >= 400 ? response.status : 502);
    const result = await response.json();
    return res.status(200).json({ ok: result?.ok === true });
  } catch (error) {
    return fail(error.name === 'TimeoutError' ? 504 : 502);
  }
};
