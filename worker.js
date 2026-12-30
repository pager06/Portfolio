// Serves the site's files. Videos get proper "Range" answers (206 Partial Content),
// which iPhone Safari needs before it will play a video.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // one address for Google: www and the old workers.dev link forward to thecontentedit.org
    if (url.hostname === 'www.thecontentedit.org' || url.hostname.endsWith('.workers.dev')) {
      return Response.redirect(`https://thecontentedit.org${url.pathname}${url.search}`, 301);
    }
    const res = await env.ASSETS.fetch(request);
    const range = request.headers.get('Range');
    if (!range || res.status !== 200 || !url.pathname.startsWith('/videos/')) return res;

    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    const body = await res.arrayBuffer();
    const size = body.byteLength;
    let start, end;
    if (m && m[1] !== '') {
      start = Number(m[1]);
      end = m[2] !== '' ? Math.min(Number(m[2]), size - 1) : size - 1;
    } else if (m && m[2] !== '') {
      start = Math.max(0, size - Number(m[2])); // "bytes=-500": the last 500 bytes
      end = size - 1;
    }
    if (start === undefined || start > end || start >= size) {
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    }
    const headers = new Headers(res.headers);
    headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
    headers.set('Content-Length', String(end - start + 1));
    headers.set('Accept-Ranges', 'bytes');
    return new Response(body.slice(start, end + 1), { status: 206, headers });
  },
};
