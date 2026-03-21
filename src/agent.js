const Anthropic = require('@anthropic-ai/sdk');

class Agent {
  constructor() {
    this.client = new Anthropic();
    this.conversations = new Map(); // per-user conversation history
  }

  _getHistory(userId) {
    if (!this.conversations.has(userId)) {
      this.conversations.set(userId, []);
    }
    return this.conversations.get(userId);
  }

  async processMessage(userId, userMessage, context = {}) {
    const history = this._getHistory(userId);

    history.push({ role: 'user', content: userMessage });

    // Keep last 20 messages to avoid token overflow
    if (history.length > 20) {
      history.splice(0, history.length - 20);
    }

    const systemPrompt = `You are a LinkedIn posting assistant that talks to the user via WhatsApp. You help them create, refine, and publish LinkedIn posts.

Your capabilities:
- Draft LinkedIn posts on any topic the user describes
- Refine and edit post drafts based on feedback
- Post content directly to their LinkedIn profile when they confirm

Current LinkedIn status: ${context.linkedinConnected ? 'Connected' : 'Not connected'}

IMPORTANT RULES:
1. When the user asks you to draft or write a post, generate a professional LinkedIn post and present it for review.
2. When presenting a draft, end with: "Want me to post this to LinkedIn? Reply *yes* to publish or tell me what to change."
3. When the user confirms (says yes/post it/go ahead/publish), respond with EXACTLY this format on its own line:
   [ACTION:POST] followed by the final post content
4. If LinkedIn is not connected, tell the user to connect first by visiting the auth URL.
5. Keep posts professional, engaging, and suitable for LinkedIn.
6. Use line breaks and emojis where appropriate for LinkedIn formatting.
7. If the user just wants to chat, be friendly and helpful.
8. When the user says "post:" or "post on linkedin:" followed by content, treat that as direct content to post (still confirm first).

Do NOT include [ACTION:POST] unless the user has explicitly confirmed they want to publish.`;

    const response = await this.client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: systemPrompt,
      messages: history,
    });

    const assistantMessage = response.content[0].text;
    history.push({ role: 'assistant', content: assistantMessage });

    // Check if the agent wants to post
    const actionMatch = assistantMessage.match(/\[ACTION:POST\]\s*([\s\S]+)/);
    if (actionMatch) {
      const postContent = actionMatch[1].trim();
      const displayMessage = assistantMessage.replace(/\[ACTION:POST\]\s*[\s\S]+/, '').trim();
      return {
        type: 'post',
        postContent,
        reply: displayMessage || null,
      };
    }

    return {
      type: 'message',
      reply: assistantMessage,
    };
  }

  clearHistory(userId) {
    this.conversations.delete(userId);
  }
}

module.exports = Agent;
