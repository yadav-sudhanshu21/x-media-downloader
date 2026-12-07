export default async function handler(req, res) {
  if (req.query.key !== 'sudhanshu2026') {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const testTweetId = '1708152398914306278';
  const host = req.headers.host || 'freetwittervideodownloader.com';
  const protocol = host.includes('localhost') ? 'http' : 'https';

  try {
    const localRes = await fetch(`${protocol}://${host}/api/twitter?id=${testTweetId}`);
    let hasValidVideo = false;

    if (localRes.ok) {
      const localJson = await localRes.json();
      const synMedia = localJson?.syndicationData?.mediaDetails || localJson?.syndicationData?.video?.variants || [];
      const fxMedia = localJson?.fxData?.media?.videos || localJson?.fxData?.media?.all || [];
      if (synMedia.length > 0 || fxMedia.length > 0) {
        hasValidVideo = true;
      }
    }

    if (!hasValidVideo) {
      const fxRes = await fetch(`https://api.fxtwitter.com/status/${testTweetId}`, {
        headers: { 'User-Agent': 'Mozilla/5.0' }
      });
      if (fxRes.ok) {
        const fxJson = await fxRes.json();
        const videos = fxJson?.tweet?.media?.videos || fxJson?.tweet?.media?.all || [];
        if (Array.isArray(videos) && videos.some((v) => v?.url && v.url.includes('.mp4'))) {
          hasValidVideo = true;
        }
      }
    }

    if (!hasValidVideo) {
      return res.status(503).json({ status: 'degraded' });
    }

    return res.status(200).json({ status: 'healthy', timestamp: new Date().toISOString() });
  } catch (error) {
    return res.status(500).json({ status: 'error' });
  }
}
