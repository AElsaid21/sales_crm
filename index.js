require('dotenv').config();

const WhatsAppClient = require('./src/whatsapp');
const LinkedInClient = require('./src/linkedin');
const Agent = require('./src/agent');
const createAuthServer = require('./src/server');

// Initialize services
const linkedin = new LinkedInClient();
const agent = new Agent();

// Track pending posts per user (awaiting confirmation after [ACTION:POST])
const pendingPosts = new Map();

// Handle incoming WhatsApp messages
async function handleMessage(message) {
  const userId = message.from;
  const text = message.body.trim();

  // Skip empty messages
  if (!text) return;

  console.log(`📩 [${userId}]: ${text}`);

  // Command: /help
  if (text.toLowerCase() === '/help') {
    await message.reply(
      `🤖 *LinkedIn Posting Agent*\n\n` +
      `Here's what I can do:\n\n` +
      `📝 *Draft a post* — Just describe what you want to post about\n` +
      `   Example: "Write a post about AI trends in 2026"\n\n` +
      `📤 *Direct post* — Say "Post: [your content]"\n` +
      `   Example: "Post: Excited to announce..."\n\n` +
      `🔗 *Connect LinkedIn* — Say "connect" to get the auth link\n\n` +
      `🗑️ *Clear chat* — Say "/clear" to reset our conversation\n\n` +
      `Just chat naturally — I'll help you craft the perfect LinkedIn post!`
    );
    return;
  }

  // Command: /clear
  if (text.toLowerCase() === '/clear') {
    agent.clearHistory(userId);
    await message.reply('🗑️ Conversation cleared! Start fresh anytime.');
    return;
  }

  // Command: connect linkedin
  if (text.toLowerCase() === 'connect' || text.toLowerCase() === 'connect linkedin') {
    if (linkedin.isAuthenticated()) {
      await message.reply('✅ LinkedIn is already connected! You can start posting.');
    } else {
      const port = process.env.PORT || 3000;
      await message.reply(
        `🔗 To connect your LinkedIn account, open this link in your browser:\n\n` +
        `http://localhost:${port}/auth/linkedin\n\n` +
        `After authorizing, come back here and you'll be ready to post!`
      );
    }
    return;
  }

  // Command: status
  if (text.toLowerCase() === 'status') {
    const linkedinStatus = linkedin.isAuthenticated() ? '✅ Connected' : '❌ Not connected';
    await message.reply(
      `📊 *Status*\n\n` +
      `LinkedIn: ${linkedinStatus}\n` +
      `WhatsApp: ✅ Connected`
    );
    return;
  }

  // Process through AI agent
  const result = await agent.processMessage(userId, text, {
    linkedinConnected: linkedin.isAuthenticated(),
  });

  if (result.type === 'post') {
    // Agent wants to post — do it
    if (!linkedin.isAuthenticated()) {
      await message.reply(
        '❌ LinkedIn is not connected yet. Send "connect" to get the authorization link.'
      );
      return;
    }

    try {
      await linkedin.createTextPost(result.postContent);
      const confirmMsg = result.reply
        ? `${result.reply}\n\n✅ Posted to LinkedIn successfully!`
        : '✅ Your post is now live on LinkedIn!';
      await message.reply(confirmMsg);
      console.log(`✅ Posted to LinkedIn for ${userId}`);
    } catch (error) {
      console.error('LinkedIn post error:', error.response?.data || error.message);
      await message.reply(
        `❌ Failed to post to LinkedIn: ${error.response?.data?.message || error.message}\n\n` +
        `The post content has been saved. Try again or say "connect" to re-authenticate.`
      );
    }
  } else {
    // Regular message response
    await message.reply(result.reply);
  }
}

// LinkedIn auth success callback
function onLinkedInAuth(profile) {
  console.log(`✅ LinkedIn connected for: ${profile.name} (${profile.urn})`);
}

// Start everything
async function main() {
  console.log('═══════════════════════════════════════');
  console.log('  LinkedIn + WhatsApp Posting Agent');
  console.log('═══════════════════════════════════════\n');

  // Start the OAuth web server
  createAuthServer(linkedin, onLinkedInAuth);

  // If we have a saved access token, pre-load profile
  if (linkedin.isAuthenticated()) {
    try {
      const profile = await linkedin.getProfile();
      console.log(`✅ LinkedIn pre-authenticated as: ${profile.name}`);
    } catch (err) {
      console.log('⚠️  Saved LinkedIn token may be expired. Please re-authenticate.');
      linkedin.accessToken = null;
    }
  }

  // Start WhatsApp
  const whatsapp = new WhatsAppClient(handleMessage);
  await whatsapp.start();
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
