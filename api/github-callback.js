export default async function handler(req, res) {
  const { code, error } = req.query;
  const returnUrl = process.env.APP_RETURN_URL || 'https://marceloto-krl.firebaseapp.com';

  if (error) {
    return res.redirect(`${returnUrl}?oauth_provider=github&oauth_error=${encodeURIComponent(String(error))}`);
  }
  if (!code) {
    return res.redirect(`${returnUrl}?oauth_provider=github&oauth_error=missing_code`);
  }

  try {
    const tokenResp = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code
      })
    });
    const tokenData = await tokenResp.json();
    if (!tokenData.access_token) {
      return res.redirect(`${returnUrl}?oauth_provider=github&oauth_error=token_exchange_failed`);
    }

    const userResp = await fetch('https://api.github.com/user', {
      headers: { Authorization: `Bearer ${tokenData.access_token}`, 'User-Agent': 'Marceloto-KRL' }
    });
    const ghUser = await userResp.json();

    const params = new URLSearchParams({
      oauth_provider: 'github',
      oauth_connected: '1',
      oauth_login: ghUser.login || '',
      oauth_name: ghUser.name || ghUser.login || '',
      oauth_email: ghUser.email || '',
      oauth_avatar: ghUser.avatar_url || ''
    });
    return res.redirect(`${returnUrl}?${params.toString()}`);
  } catch (err) {
    return res.redirect(`${returnUrl}?oauth_provider=github&oauth_error=callback_exception`);
  }
}
