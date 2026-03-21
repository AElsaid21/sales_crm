# LinkedIn + WhatsApp Posting Agent

An AI-powered agent that lets you create and publish LinkedIn posts directly from WhatsApp conversations. Powered by Claude AI.

## How It Works

1. **WhatsApp** — You chat with the agent on WhatsApp (scans QR code to connect)
2. **Claude AI** — The agent understands your intent, drafts posts, and refines them based on your feedback
3. **LinkedIn API** — When you confirm, it publishes the post to your LinkedIn profile

## Setup

### 1. Prerequisites

- Node.js 18+
- A LinkedIn Developer App ([create one here](https://www.linkedin.com/developers/apps))
  - Add the **"Share on LinkedIn"** and **"Sign In with LinkedIn using OpenID Connect"** products
- An Anthropic API key
- WhatsApp on your phone

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```
LINKEDIN_CLIENT_ID=your_client_id
LINKEDIN_CLIENT_SECRET=your_client_secret
LINKEDIN_REDIRECT_URI=http://localhost:3000/auth/linkedin/callback
ANTHROPIC_API_KEY=your_anthropic_key
```

### 4. Run

```bash
npm start
```

### 5. Connect

1. **WhatsApp**: Scan the QR code shown in the terminal with your WhatsApp
2. **LinkedIn**: Send "connect" on WhatsApp to get the auth link, or visit `http://localhost:3000/auth/linkedin`

## WhatsApp Commands

| Command | Description |
|---------|-------------|
| `/help` | Show available commands |
| `connect` | Get LinkedIn authorization link |
| `status` | Check connection status |
| `/clear` | Clear conversation history |
| `Post: [content]` | Draft a post with specific content |
| Any message | Chat naturally — describe what you want to post about |

## Example Conversation

```
You:   Write a LinkedIn post about our new product launch
Agent: Here's a draft:

       🚀 Thrilled to announce [Product Name]!
       ...
       Want me to post this to LinkedIn? Reply *yes* to publish or tell me what to change.

You:   Make it shorter and add more emojis
Agent: Here's the updated version:
       ...
       Want me to post this to LinkedIn? Reply *yes* to publish or tell me what to change.

You:   Yes, post it!
Agent: ✅ Your post is now live on LinkedIn!
```

## Architecture

```
src/
├── agent.js      # Claude AI agent — understands messages, drafts posts
├── linkedin.js   # LinkedIn API client — OAuth + posting
├── whatsapp.js   # WhatsApp client — QR auth + message handling
└── server.js     # Express server — LinkedIn OAuth callback
index.js          # Main entry point — wires everything together
```

## LinkedIn App Setup

1. Go to [LinkedIn Developers](https://www.linkedin.com/developers/apps)
2. Create a new app (you need a LinkedIn Page to associate it with)
3. Under **Products**, request access to:
   - **Share on LinkedIn** (for posting)
   - **Sign In with LinkedIn using OpenID Connect** (for authentication)
4. Under **Auth**, add `http://localhost:3000/auth/linkedin/callback` as an authorized redirect URL
5. Copy your Client ID and Client Secret to `.env`
