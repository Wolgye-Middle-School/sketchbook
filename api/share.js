// 암호화된 스케치북 공유 저장소 (Vercel Blob)
// 서버는 브라우저에서 이미 비밀번호로 잠근 데이터만 받아 보관한다. 비밀번호와 원본 사진은 서버에 오지 않는다.
import { put, get, list, del } from '@vercel/blob';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const ID = /^[0-9a-f]{20}$/;
const FILE = /^(m|c\d{1,3})\.json$/;
const MAX = 4 * 1024 * 1024;
// 저장소가 비공개(private)인지 공개(public)인지에 맞춰 자동으로 맞춘다
let ACCESS = process.env.SHARE_BLOB_ACCESS || null;
const tryBoth = async fn => {
  if (ACCESS) return fn(ACCESS);
  try { const r = await fn('private'); ACCESS = 'private'; return r; }
  catch (e) { const r = await fn('public'); ACCESS = 'public'; return r; }
};

const secret = () => process.env.SHARE_SECRET || process.env.BLOB_READ_WRITE_TOKEN || '';
const keyFor = id => createHmac('sha256', secret()).update('share:' + id).digest('hex');
const okKey = (id, key) => {
  const a = Buffer.from(keyFor(id)), b = Buffer.from(String(key || ''));
  return a.length === b.length && timingSafeEqual(a, b);
};
const readBody = req => new Promise((ok, no) => {
  if (typeof req.body === 'string') return ok(req.body);
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return ok(JSON.stringify(req.body));
  const parts = []; let n = 0;
  req.on('data', c => { n += c.length; if (n > MAX) { no(new Error('too_large')); req.destroy(); } else parts.push(c); });
  req.on('end', () => ok(Buffer.concat(parts).toString('utf8')));
  req.on('error', no);
});
const sealed = o => o && typeof o.iv === 'string' && typeof o.ct === 'string' && o.iv.length < 64 && /^[A-Za-z0-9+/=]+$/.test(o.ct);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!secret()) return res.status(500).json({ error: 'not_configured' });
  const { op, id, f, key } = req.query;
  try {
    if (op === 'new' && req.method === 'POST') {
      const nid = randomBytes(10).toString('hex');
      return res.status(200).json({ id: nid, key: keyFor(nid) });
    }
    if (!ID.test(String(id || ''))) return res.status(400).json({ error: 'bad_id' });
    if (op === 'get' && req.method === 'GET') {
      if (!FILE.test(String(f || ''))) return res.status(400).json({ error: 'bad_file' });
      let r = null;
      try { r = await tryBoth(a => get(`s/${id}/${f}`, { access: a })); } catch (e) { r = null; }
      if (!r || r.statusCode !== 200) return res.status(404).json({ error: 'not_found' });
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'private, max-age=300');
      const reader = r.stream.getReader();
      for (;;) { const { done, value } = await reader.read(); if (done) break; res.write(Buffer.from(value)); }
      return res.end();
    }
    if (op === 'put' && req.method === 'POST') {
      if (!okKey(id, key)) return res.status(403).json({ error: 'bad_key' });
      if (!FILE.test(String(f || ''))) return res.status(400).json({ error: 'bad_file' });
      const body = await readBody(req);
      if (body.length > MAX) return res.status(413).json({ error: 'too_large' });
      let o; try { o = JSON.parse(body); } catch (e) { return res.status(400).json({ error: 'bad_body' }); }
      if (!sealed(o) || (f === 'm.json' && (typeof o.salt !== 'string' || !Number.isInteger(o.iter)))) return res.status(400).json({ error: 'bad_body' });
      await tryBoth(a => put(`s/${id}/${f}`, body, { access: a, contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true }));
      return res.status(200).json({ ok: true });
    }
    if (op === 'del' && req.method === 'POST') {
      if (!okKey(id, key)) return res.status(403).json({ error: 'bad_key' });
      const { blobs } = await list({ prefix: `s/${id}/` });
      if (blobs.length) await del(blobs.map(b => b.url));
      return res.status(200).json({ deleted: blobs.length });
    }
    return res.status(405).json({ error: 'bad_op' });
  } catch (e) {
    return res.status(500).json({ error: e?.message === 'too_large' ? 'too_large' : 'server_error' });
  }
}
