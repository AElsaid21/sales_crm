const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

class WhatsAppClient {
  constructor(onMessage) {
    this.client = new Client({
      authStrategy: new LocalAuth(),
      puppeteer: {
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
        ],
      },
    });

    this.onMessage = onMessage;
    this.ready = false;
    this._setup();
  }

  _setup() {
    this.client.on('qr', (qr) => {
      console.log('\n📱 Scan this QR code with WhatsApp:\n');
      qrcode.generateASCII(qr, { small: true });
      console.log('\nWaiting for scan...\n');
    });

    this.client.on('ready', () => {
      this.ready = true;
      console.log('✅ WhatsApp client is ready!');
    });

    this.client.on('authenticated', () => {
      console.log('🔐 WhatsApp authenticated successfully');
    });

    this.client.on('auth_failure', (msg) => {
      console.error('❌ WhatsApp auth failed:', msg);
    });

    this.client.on('message', async (message) => {
      // Only process messages from individual chats (not groups)
      if (message.from.endsWith('@c.us')) {
        try {
          await this.onMessage(message);
        } catch (error) {
          console.error('Error handling message:', error);
          await message.reply('⚠️ Something went wrong. Please try again.');
        }
      }
    });

    this.client.on('disconnected', (reason) => {
      this.ready = false;
      console.log('📴 WhatsApp disconnected:', reason);
    });
  }

  async start() {
    console.log('🚀 Starting WhatsApp client...');
    await this.client.initialize();
  }

  async sendMessage(chatId, text) {
    if (!this.ready) {
      throw new Error('WhatsApp client is not ready');
    }
    await this.client.sendMessage(chatId, text);
  }
}

module.exports = WhatsAppClient;
