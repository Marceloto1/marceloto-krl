export default async function handler(req, res) {
    const { code, error } = req.query;
    const frontendUrl = process.env.FRONTEND_URL || 'https://marceloto1.github.io/marceloto-krl/';

    if (error || !code) {
        return res.redirect(`${frontendUrl}?oauth_provider=roblox-studio&oauth_error=${encodeURIComponent(error || 'no_code')}`);
    }

    try {
        const clientId = process.env.ROBLOX_CLIENT_ID;
        const clientSecret = process.env.ROBLOX_CLIENT_SECRET;
        const redirectUri = process.env.ROBLOX_REDIRECT_URI;

        // 1. Intercambiar code por access_token
        const tokenRes = await fetch('https://apis.roblox.com/oauth/v1/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                client_id: clientId,
                client_secret: clientSecret,
                grant_type: 'authorization_code',
                code: String(code),
                redirect_uri: redirectUri
            })
        });
        const tokenData = await tokenRes.json();
        if (!tokenRes.ok || !tokenData.access_token) {
            throw new Error(tokenData.error_description || tokenData.error || 'token_error');
        }

        // 2. Obtener perfil oficial de Roblox
        const userRes = await fetch('https://apis.roblox.com/oauth/v1/userinfo', {
            headers: { Authorization: `Bearer ${tokenData.access_token}` }
        });
        const profile = await userRes.json();

        const redirect = new URL(frontendUrl);
        redirect.searchParams.set('oauth_provider', 'roblox-studio');
        redirect.searchParams.set('oauth_connected', '1');
        redirect.searchParams.set('oauth_login', profile.preferred_username || profile.name || 'roblox_user');
        redirect.searchParams.set('oauth_name', profile.name || profile.preferred_username || 'Roblox User');
        redirect.searchParams.set('oauth_avatar', profile.picture || '');
        return res.redirect(redirect.toString());
    } catch (err) {
        return res.redirect(`${frontendUrl}?oauth_provider=roblox-studio&oauth_error=${encodeURIComponent(err.message)}`);
    }
}
