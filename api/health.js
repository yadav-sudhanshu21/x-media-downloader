export default async function handler(req, res) {
  if (req.query.key !== 'sudhanshu2026') {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // Known working public video tweet ID
  const testTweetId = '2129439125183008869';
  const host = req.headers.host || 'freetwittervideodownloader.com';
  const protocol = host.includes('localhost') ? 'http' : 'https';

  try {
    const [localRes, fxRes, vxRes] = await Promise.allSettled([
      fetch(`${protocol}://${host}/api/twitter?id=${testTweetId}`),
      fetch(`https://api.fxtwitter.com/status/${testTweetId}`, {
        headers: { 'User-Agent': 'FreeTwitterVideoDownloader-HealthCheck/1.0' }
      }),
      fetch(`https://api.vxtwitter.com/Twitter/status/${testTweetId}`, {
        headers: { 'User-Agent': 'FreeTwitterVideoDownloader-HealthCheck/1.0' }
      })
    ]);

    let hasValidMedia = false;

    if (localRes.status === 'fulfilled' && localRes.value.ok) {
      const localJson = await localRes.value.json();
      const synMedia = localJson?.syndicationData?.mediaDetails || localJson?.syndicationData?.video?.variants || [];
      const fxMedia = localJson?.fxData?.media?.videos || localJson?.fxData?.media?.all || [];
      if (synMedia.length > 0 || fxMedia.length > 0) hasValidMedia = true;
    }

    if (!hasValidMedia && fxRes.status === 'fulfilled' && fxRes.value.ok) {
      const fxJson = await fxRes.value.json();
      const videos = fxJson?.tweet?.media?.videos || fxJson?.tweet?.media?.all || [];
      if (Array.isArray(videos) && videos.some((v) => v?.url && v.url.includes('.mp4'))) {
        hasValidMedia = true;
      }
    }

    if (!hasValidMedia && vxRes.status === 'fulfilled' && vxRes.value.ok) {
      const vxJson = await vxRes.value.json();
      const media = vxJson?.media_extended || [];
      if (Array.isArray(media) && media.some((m) => m?.url && m.url.includes('.mp4'))) {
        hasValidMedia = true;
      }
    }

    if (!hasValidMedia) {
      return res.status(503).json({ status: 'degraded' });
    }

    return res.status(200).json({ status: 'healthy', timestamp: new Date().toISOString() });
  } catch (error) {
    return res.status(500).json({ status: 'error' });
  }
}
