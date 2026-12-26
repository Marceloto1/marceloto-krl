export default async function handler(req, res) {
  const { code, error } = req.query;

  // Dominio por defecto de tu app en GitHub Pages
  const appReturnUrl =
    process.env.APP_RETURN_URL || "https://marceloto1.github.io/marceloto-krl/";

  if (error) {
    const target = new URL(appReturnUrl);
    target.searchParams.set("oauth_provider", "github");
    target.searchParams.set("oauth_error", String(error));
    return res.redirect(302, target.toString());
  }

  if (!code) {
    return res.status(400).json({ error: "Falta el parámetro code de GitHub." });
  }

  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return res.status(500).json({
      error: "Faltan GITHUB_CLIENT_ID o GITHUB_CLIENT_SECRET en Vercel."
    });
  }

  try {
    // 1. Intercambiar code por access_token en servidor
    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code: String(code)
      })
    });

    const tokenData = await tokenRes.json();

    if (!tokenData.access_token) {
      const target = new URL(appReturnUrl);
      target.searchParams.set("oauth_provider", "github");
      target.searchParams.set(
        "oauth_error",
        tokenData.error_description || tokenData.error || "token_exchange_failed"
      );
      return res.redirect(302, target.toString());
    }

    const headers = {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "Marceloto-KRL-OAuth"
    };

    // 2. Obtener perfil y avatar real de GitHub
    const userRes = await fetch("https://api.github.com/user", { headers });
    const profile = await userRes.json();

    let email = profile.email || "";

    // 3. Si el correo es privado, consultar /user/emails
    if (!email) {
      const emailsRes = await fetch("https://api.github.com/user/emails", {
        headers
      });
      if (emailsRes.ok) {
        const emails = await emailsRes.json();
        const primary =
          Array.isArray(emails) &&
          (emails.find((e) => e.primary && e.verified) ||
            emails.find((e) => e.primary) ||
            emails[0]);
        email = primary?.email || "";
      }
    }

    // 4. Redirigir de vuelta a Marceloto KRL con los datos reales
    const target = new URL(appReturnUrl);
    target.searchParams.set("oauth_provider", "github");
    target.searchParams.set("oauth_login", profile.login || "");
    target.searchParams.set("oauth_name", profile.name || profile.login || "");
    target.searchParams.set("oauth_email", email);
    target.searchParams.set("oauth_avatar", profile.avatar_url || "");
    target.searchParams.set("oauth_connected", "1");

    return res.redirect(302, target.toString());
  } catch (err) {
    const target = new URL(appReturnUrl);
    target.searchParams.set("oauth_provider", "github");
    target.searchParams.set("oauth_error", "server_error");
    return res.redirect(302, target.toString());
  }
}
