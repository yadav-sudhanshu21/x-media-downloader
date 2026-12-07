export default async function handler(req, res) {
  // Known permanent public test post with video (X official account)
  const testTweetId = '1708152398914306278';

  try {
    const [fxRes, vxRes] = await Promise.allSettled([
      fetch(`https://api.fxtwitter.com/status/${testTweetId}`),
      fetch(`https://api.vxtwitter.com/Twitter/status/${testTweetId}`)
    ]);

    let hasValidVideo = false;

    if (fxRes.status === 'fulfilled' && fxRes.value.ok) {
      const fxJson = await fxRes.value.json();
      const videos = fxJson?.tweet?.media?.videos || fxJson?.tweet?.media?.all || [];
      if (videos.some((v) => v?.url && v.url.includes('.mp4'))) {
        hasValidVideo = true;
      }
    }

    if (!hasValidVideo && vxRes.status === 'fulfilled' && vxRes.value.ok) {
      const vxJson = await vxRes.value.json();
      const media = vxJson?.media_extended || [];
      if (media.some((m) => m?.url && m.url.includes('.mp4'))) {
        hasValidVideo = true;
      }
    }

    if (!hasValidVideo) {
      return res.status(503).json({
        status: 'degraded',
        message: 'Upstream Twitter media extractors did not return an MP4 stream',
        timestamp: new Date().toISOString()
      });
    }

    return res.status(200).json({
      status: 'healthy',
      message: 'Extraction and MP4 stream verified',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
}
