const axios = require('axios');
const express = require('express');

class LinkedInClient {
  constructor() {
    this.clientId = process.env.LINKEDIN_CLIENT_ID;
    this.clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
    this.redirectUri = process.env.LINKEDIN_REDIRECT_URI || 'http://localhost:3000/auth/linkedin/callback';
    this.accessToken = process.env.LINKEDIN_ACCESS_TOKEN || null;
    this.personUrn = null;
  }

  // Generate OAuth authorization URL
  getAuthUrl() {
    const scopes = ['openid', 'profile', 'w_member_social'];
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      scope: scopes.join(' '),
      state: 'linkedin_auth_' + Date.now(),
    });
    return `https://www.linkedin.com/oauth/v2/authorization?${params}`;
  }

  // Exchange authorization code for access token
  async exchangeCodeForToken(code) {
    const response = await axios.post(
      'https://www.linkedin.com/oauth/v2/accessToken',
      new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: this.clientId,
        client_secret: this.clientSecret,
        redirect_uri: this.redirectUri,
      }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );
    this.accessToken = response.data.access_token;
    return this.accessToken;
  }

  // Get the authenticated user's profile URN
  async getProfile() {
    const response = await axios.get('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: `Bearer ${this.accessToken}` },
    });
    this.personUrn = `urn:li:person:${response.data.sub}`;
    return {
      name: response.data.name,
      urn: this.personUrn,
    };
  }

  // Create a text post on LinkedIn
  async createTextPost(text) {
    if (!this.accessToken) {
      throw new Error('Not authenticated. Please connect LinkedIn first.');
    }

    if (!this.personUrn) {
      await this.getProfile();
    }

    const payload = {
      author: this.personUrn,
      lifecycleState: 'PUBLISHED',
      specificContent: {
        'com.linkedin.ugc.ShareContent': {
          shareCommentary: { text },
          shareMediaCategory: 'NONE',
        },
      },
      visibility: {
        'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
      },
    };

    const response = await axios.post(
      'https://api.linkedin.com/v2/ugcPosts',
      payload,
      {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
          'X-Restli-Protocol-Version': '2.0.0',
        },
      }
    );

    return response.data;
  }

  // Create a post with an article/link
  async createLinkPost(text, linkUrl, linkTitle, linkDescription) {
    if (!this.accessToken) {
      throw new Error('Not authenticated. Please connect LinkedIn first.');
    }

    if (!this.personUrn) {
      await this.getProfile();
    }

    const payload = {
      author: this.personUrn,
      lifecycleState: 'PUBLISHED',
      specificContent: {
        'com.linkedin.ugc.ShareContent': {
          shareCommentary: { text },
          shareMediaCategory: 'ARTICLE',
          media: [
            {
              status: 'READY',
              originalUrl: linkUrl,
              title: { text: linkTitle || '' },
              description: { text: linkDescription || '' },
            },
          ],
        },
      },
      visibility: {
        'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
      },
    };

    const response = await axios.post(
      'https://api.linkedin.com/v2/ugcPosts',
      payload,
      {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
          'X-Restli-Protocol-Version': '2.0.0',
        },
      }
    );

    return response.data;
  }

  isAuthenticated() {
    return !!this.accessToken;
  }
}

module.exports = LinkedInClient;
