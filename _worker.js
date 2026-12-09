export default {
  async fetch(request, env) {
    const range = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get('Range') ?? '');
    const isVideo = new URL(request.url).pathname.endsWith('.mp4');

    if (request.method !== 'GET' || !isVideo || !range || (!range[1] && !range[2])) {
      return env.ASSETS.fetch(request);
    }

    const asset = await env.ASSETS.fetch(new Request(request.url));
    if (asset.status !== 200 || asset.headers.get('Content-Type') !== 'video/mp4') {
      return asset;
    }

    const ifRange = request.headers.get('If-Range');
    if (ifRange && ifRange !== asset.headers.get('ETag') && ifRange !== asset.headers.get('Last-Modified')) {
      return asset;
    }

    // Pages serves the entire file for a range request. This handler is routed only to tutorial clips.
    const bytes = await asset.arrayBuffer();
    const size = bytes.byteLength;
    const start = range[1] ? Number(range[1]) : Math.max(size - Number(range[2]), 0);
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size || start > end) {
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    }

    const headers = new Headers(asset.headers);
    headers.delete('Content-Encoding');
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
    headers.set('Content-Length', String(end - start + 1));
    return new Response(bytes.slice(start, end + 1), { status: 206, headers });
  },
};
