import crypto from 'crypto';

export const config = { api: { bodyParser: false } };

const CLOUD = process.env.VITE_CLD_CLOUD;
const KEY   = process.env.VITE_CLD_KEY;
const SECRET= process.env.VITE_CLD_SECRET;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks);

  const ts  = Math.floor(Date.now() / 1000);
  const sig = crypto.createHash('sha1').update(`timestamp=${ts}${SECRET}`).digest('hex');

  const fd = new FormData();
  fd.append('file', new Blob([body]), 'image.png');
  fd.append('timestamp', String(ts));
  fd.append('api_key', KEY);
  fd.append('signature', sig);

  const up = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, { method: 'POST', body: fd });
  if (!up.ok) {
    const t = await up.text();
    return res.status(502).json({ error: `Cloudinary upload: ${up.status} — ${t}` });
  }

  const { public_id, format } = await up.json();
  const upscaleUrl = `https://res.cloudinary.com/${CLOUD}/image/upload/e_upscale/${public_id}.${format || 'png'}`;

  const dl = await fetch(upscaleUrl);
  if (!dl.ok) return res.status(502).json({ error: `Cloudinary upscale: ${dl.status} — check your plan supports e_upscale` });

  const buf = Buffer.from(await dl.arrayBuffer());
  res.setHeader('Content-Type', dl.headers.get('content-type') || 'image/png');
  res.status(200).send(buf);
}
