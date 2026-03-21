const express = require('express');

function createAuthServer(linkedinClient, onAuthSuccess) {
  const app = express();
  const port = process.env.PORT || 3000;

  app.get('/auth/linkedin', (req, res) => {
    const authUrl = linkedinClient.getAuthUrl();
    res.redirect(authUrl);
  });

  app.get('/auth/linkedin/callback', async (req, res) => {
    const { code, error } = req.query;

    if (error) {
      return res.send(`<h2>Authorization failed</h2><p>${error}</p>`);
    }

    try {
      await linkedinClient.exchangeCodeForToken(code);
      const profile = await linkedinClient.getProfile();

      if (onAuthSuccess) {
        onAuthSuccess(profile);
      }

      res.send(`
        <h2>✅ LinkedIn Connected!</h2>
        <p>Welcome, <strong>${profile.name}</strong>!</p>
        <p>You can now go back to WhatsApp and start posting.</p>
        <p>Your access token has been saved for this session.</p>
      `);
    } catch (err) {
      console.error('LinkedIn auth error:', err.message);
      res.send(`<h2>❌ Error</h2><p>${err.message}</p>`);
    }
  });

  app.get('/', (req, res) => {
    res.send(`
      <h2>LinkedIn + WhatsApp Agent</h2>
      <p><a href="/auth/linkedin">Connect LinkedIn</a></p>
      <p>Status: ${linkedinClient.isAuthenticated() ? '✅ Connected' : '❌ Not Connected'}</p>
    `);
  });

  app.listen(port, () => {
    console.log(`🌐 Auth server running at http://localhost:${port}`);
    console.log(`   Connect LinkedIn: http://localhost:${port}/auth/linkedin`);
  });

  return app;
}

module.exports = createAuthServer;
