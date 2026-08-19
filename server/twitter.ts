import { TwitterApi } from 'twitter-api-v2';
import type { Article, TwitterSettings, TwitterTweetLog } from '../src/types';
import { db } from './db';

let twitterClient: TwitterApi | null = null;
let clientInitAttempted = false;

// Category specific hashtags
const CATEGORY_HASHTAGS: Record<string, string[]> = {
  Cricket: ['#Cricket', '#WTC', '#SportsPulse'],
  Football: ['#Football', '#Soccer', '#UCL', '#EPL', '#SportsPulse'],
  'American Football': ['#NFL', '#Football', '#SportsPulse'],
  Tennis: ['#Tennis', '#ATP', '#WTA', '#SportsPulse'],
  Baseball: ['#MLB', '#Baseball', '#SportsPulse'],
  Athletics: ['#Athletics', '#TrackAndField', '#SportsPulse'],
  Basketball: ['#NBA', '#Basketball', '#SportsPulse'],
  Motorsport: ['#F1', '#Motorsport', '#Racing', '#SportsPulse'],
  'Other Sports': ['#Sports', '#SportsPulse'],
};

/**
 * Lazy initialization of the Twitter API client using OAuth 1.0a user context or Bearer
 */
export function getTwitterClient(): TwitterApi | null {
  if (twitterClient) return twitterClient;
  if (clientInitAttempted) return null;
  clientInitAttempted = true;

  const appKey = process.env.TWITTER_API_KEY;
  const appSecret = process.env.TWITTER_API_SECRET;
  const accessToken = process.env.TWITTER_ACCESS_TOKEN;
  const accessSecret = process.env.TWITTER_ACCESS_SECRET;
  const bearerToken = process.env.TWITTER_BEARER_TOKEN;

  // Prefer User context OAuth 1.0a (required for write/tweet permissions on X API v2 Free/Basic)
  if (appKey && appSecret && accessToken && accessSecret) {
    try {
      twitterClient = new TwitterApi({
        appKey,
        appSecret,
        accessToken,
        accessSecret,
      });
      console.log('[Twitter/X Engine] Initialized TwitterApi with OAuth 1.0a User Context.');
      return twitterClient;
    } catch (err) {
      console.warn('[Twitter/X Engine] Failed initializing Twitter client:', (err as Error).message);
    }
  } else if (bearerToken) {
    try {
      twitterClient = new TwitterApi(bearerToken);
      console.log('[Twitter/X Engine] Initialized TwitterApi with Bearer Token.');
      return twitterClient;
    } catch (err) {
      console.warn('[Twitter/X Engine] Failed initializing Twitter bearer client:', (err as Error).message);
    }
  }

  return null;
}

/**
 * Check whether Twitter API is configured in the environment
 */
export function isTwitterConfigured(): boolean {
  const appKey = process.env.TWITTER_API_KEY;
  const appSecret = process.env.TWITTER_API_SECRET;
  const accessToken = process.env.TWITTER_ACCESS_TOKEN;
  const accessSecret = process.env.TWITTER_ACCESS_SECRET;
  const bearerToken = process.env.TWITTER_BEARER_TOKEN;

  return Boolean((appKey && appSecret && accessToken && accessSecret) || bearerToken);
}

/**
 * Generate a formatted, character-counted sports tweet for an article
 */
export function formatTweetForArticle(
  article: Article,
  options?: {
    includeHashtags?: boolean;
    includeLink?: boolean;
    appUrl?: string;
  }
): string {
  const includeHashtags = options?.includeHashtags ?? true;
  const includeLink = options?.includeLink ?? true;
  const baseUrl = options?.appUrl || process.env.APP_URL || 'https://sportspulse.network';

  const prefix = article.isBreaking ? '🚨 BREAKING: ' : '⚡ ';
  const title = article.title.trim();
  
  // Hashtags
  let tagsStr = '';
  if (includeHashtags) {
    const categoryTags = CATEGORY_HASHTAGS[article.category] || ['#Sports', '#SportsPulse'];
    const articleSpecificTags = (article.tags || [])
      .slice(0, 2)
      .map((t) => `#${t.replace(/[^a-zA-Z0-9]/g, '')}`)
      .filter((t) => t.length > 2);
    
    const combined = Array.from(new Set([...categoryTags.slice(0, 2), ...articleSpecificTags, '#SportsPulse'])).slice(0, 3);
    tagsStr = combined.join(' ');
  }

  // Article URL
  const linkStr = includeLink ? `${baseUrl.replace(/\/$/, '')}?article=${encodeURIComponent(article.slug || article.id)}` : '';

  // Calculate length budget for headline & summary
  // Twitter counts links as ~23 chars (t.co)
  const linkCost = includeLink ? 24 : 0;
  const tagsCost = tagsStr ? tagsStr.length + 2 : 0;
  const prefixCost = prefix.length;
  const availableForText = 275 - linkCost - tagsCost - prefixCost;

  let body = title;
  if (body.length > availableForText) {
    body = body.slice(0, availableForText - 3) + '...';
  } else if (article.summary && availableForText - body.length > 40) {
    const remaining = availableForText - body.length - 3;
    const summaryShort = article.summary.slice(0, remaining).replace(/\s+[^\s]*$/, '') + '...';
    body = `${body}\n\n${summaryShort}`;
  }

  const parts = [
    `${prefix}${body}`,
    tagsStr,
    linkStr,
  ].filter(Boolean);

  return parts.join('\n\n').trim();
}

/**
 * Post an article to Twitter / X
 */
export async function postArticleToTwitter(
  article: Article,
  options?: {
    isAutomated?: boolean;
    customText?: string;
  }
): Promise<{
  success: boolean;
  tweetId?: string;
  tweetUrl?: string;
  tweetText: string;
  intentUrl: string;
  mode: 'api_posted' | 'intent_fallback';
  error?: string;
}> {
  const tweetText = options?.customText || formatTweetForArticle(article);
  const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
  const isAutomated = Boolean(options?.isAutomated);

  const client = getTwitterClient();

  if (!client) {
    // Return intent fallback
    const log: TwitterTweetLog = {
      id: `tw-log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      articleId: article.id,
      articleTitle: article.title,
      tweetText,
      timestamp: new Date().toISOString(),
      status: 'intent_ready',
      isAutomated,
      error: 'Twitter API keys not configured. One-click Tweet Intent prepared.',
    };
    db.addTwitterLog(log);

    return {
      success: true,
      tweetText,
      intentUrl,
      mode: 'intent_fallback',
    };
  }

  try {
    const response = await client.v2.tweet(tweetText);
    const tweetId = response.data.id;
    const tweetUrl = `https://x.com/i/status/${tweetId}`;

    // Update article with tweet details
    db.updateArticle(article.id, {
      tweetId,
      tweetUrl,
      tweetedAt: new Date().toISOString(),
    });

    const log: TwitterTweetLog = {
      id: `tw-log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      articleId: article.id,
      articleTitle: article.title,
      tweetId,
      tweetUrl,
      tweetText,
      timestamp: new Date().toISOString(),
      status: 'posted',
      isAutomated,
    };
    db.addTwitterLog(log);

    console.log(`[Twitter/X Engine] Successfully posted article to Twitter: ${tweetUrl}`);

    return {
      success: true,
      tweetId,
      tweetUrl,
      tweetText,
      intentUrl,
      mode: 'api_posted',
    };
  } catch (err: any) {
    const errorMsg = err?.data?.detail || err?.message || 'Unknown Twitter API error';
    console.warn('[Twitter/X Engine] Error posting tweet via API:', errorMsg);

    const log: TwitterTweetLog = {
      id: `tw-log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      articleId: article.id,
      articleTitle: article.title,
      tweetText,
      timestamp: new Date().toISOString(),
      status: 'failed',
      isAutomated,
      error: errorMsg,
    };
    db.addTwitterLog(log);

    return {
      success: false,
      tweetText,
      intentUrl,
      mode: 'intent_fallback',
      error: errorMsg,
    };
  }
}

/**
 * Get current Twitter automation configuration & status
 */
export function getTwitterAutomationSettings(): TwitterSettings {
  const dbSettings = db.getTwitterSettings();
  return {
    autoTweetEnabled: dbSettings.autoTweetEnabled ?? (process.env.TWITTER_AUTO_TWEET_ENABLED === 'true'),
    tweetBreakingOnly: dbSettings.tweetBreakingOnly ?? false,
    includeHashtags: dbSettings.includeHashtags ?? true,
    includeLink: dbSettings.includeLink ?? true,
    configured: isTwitterConfigured(),
    username: dbSettings.username || (isTwitterConfigured() ? '@SportsPulseLive' : undefined),
  };
}

/**
 * Verify Twitter credentials
 */
export async function testTwitterConnection(): Promise<{
  connected: boolean;
  message: string;
  user?: any;
}> {
  const client = getTwitterClient();
  if (!client) {
    return {
      connected: false,
      message: 'Twitter API credentials are not set in environment (TWITTER_API_KEY, TWITTER_API_SECRET, TWITTER_ACCESS_TOKEN, TWITTER_ACCESS_SECRET).',
    };
  }

  try {
    const me = await client.v2.me();
    return {
      connected: true,
      message: `Successfully connected to Twitter as @${me.data.username} (${me.data.name})`,
      user: me.data,
    };
  } catch (err: any) {
    return {
      connected: false,
      message: `Twitter API authentication failed: ${err?.data?.detail || err?.message}`,
    };
  }
}
