/**
 * Sports Pulse Universal Social Sharing Engine
 * Strict canonical URL generation, validation, Open Graph sync, and cross-platform sharing.
 */

export interface ShareArticleParams {
  title: string;
  slug: string;
  url?: string;
  imageUrl: string;
  summary: string;
  category?: string;
  tags?: string[];
}

export type SharePlatform =
  | 'facebook'
  | 'twitter'
  | 'linkedin'
  | 'whatsapp'
  | 'telegram'
  | 'email'
  | 'copy'
  | 'native'
  | 'instagram';

export interface ShareResult {
  success: boolean;
  platform: SharePlatform;
  canonicalUrl: string;
  message: string;
  action?: 'opened' | 'copied' | 'native_shared' | 'fallback_copied';
  error?: string;
}

/**
 * Derives and validates the canonical public URL for an article.
 * Guarantees valid HTTPS, public domain, and no localhost or internal DB/API paths.
 */
export function getCanonicalArticleUrl(slug: string, explicitUrl?: string): string {
  const cleanSlug = encodeURIComponent(slug.trim().replace(/^\/+|\/+$/g, ''));
  const fallbackBase = 'https://sportspulse.network';

  if (explicitUrl && isValidShareUrl(explicitUrl)) {
    return explicitUrl;
  }

  if (typeof window !== 'undefined' && window.location) {
    const origin = window.location.origin;
    // Check if origin is a valid public HTTPS URL and not localhost / 127.0.0.1
    if (
      origin.startsWith('https://') &&
      !origin.includes('localhost') &&
      !origin.includes('127.0.0.1') &&
      !origin.includes('0.0.0.0') &&
      !origin.includes('lovable.app')
    ) {
      return `${origin}/article/${cleanSlug}`;
    }
  }

  return `${fallbackBase}/article/${cleanSlug}`;
}

/**
 * Validates that an article URL is a publicly accessible HTTPS canonical URL.
 */
export function isValidShareUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();

  // Must start with https://
  if (!trimmed.startsWith('https://')) return false;

  // Must not be internal or localhost
  const forbiddenPatterns = [
    'localhost',
    '127.0.0.1',
    '0.0.0.0',
    'lovable.app',
    '/api/',
    'internal',
  ];

  for (const pattern of forbiddenPatterns) {
    if (trimmed.toLowerCase().includes(pattern)) {
      return false;
    }
  }

  return true;
}

/**
 * Robust clipboard copy utility with fallback for iframes and older environments.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  // Try Modern Clipboard API first
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to fallback
    }
  }

  // Fallback using temporary textarea
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    textArea.setAttribute('readonly', '');
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    return successful;
  } catch (err) {
    console.error('Fallback clipboard copy failed:', err);
    return false;
  }
}

/**
 * Formats clean hashtags for social platforms
 */
export function formatHashtags(tags?: string[], category?: string): string[] {
  const list = ['SportsPulse'];
  if (category) {
    list.push(category.replace(/[^a-zA-Z0-9]/g, ''));
  }
  if (tags && Array.isArray(tags)) {
    for (const t of tags.slice(0, 3)) {
      const clean = t.replace(/[^a-zA-Z0-9]/g, '');
      if (clean && !list.includes(clean)) {
        list.push(clean);
      }
    }
  }
  return list;
}

/**
 * Universal Share Function
 * Executes the verified official sharing flow for the selected platform.
 */
export async function shareArticle(
  params: ShareArticleParams,
  platform: SharePlatform
): Promise<ShareResult> {
  const canonicalUrl = getCanonicalArticleUrl(params.slug, params.url);
  const hashtags = formatHashtags(params.tags, params.category);
  const hashtagsTwitterStr = hashtags.join(',');
  const hashtagsTextStr = hashtags.map((h) => `#${h}`).join(' ');

  try {
    switch (platform) {
      case 'facebook': {
        // Official Facebook Web Sharer dialog
        // Requires public canonical URL with Open Graph tags
        const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(canonicalUrl)}`;
        const popup = window.open(
          fbUrl,
          'fb_share',
          'toolbar=0,status=0,resizable=1,width=620,height=580,top=100,left=100'
        );
        if (!popup || popup.closed || typeof popup.closed === 'undefined') {
          // Popup blocked, open in new tab
          window.open(fbUrl, '_blank', 'noopener,noreferrer');
        }
        return {
          success: true,
          platform: 'facebook',
          canonicalUrl,
          action: 'opened',
          message: 'Opening Facebook share dialog...',
        };
      }

      case 'linkedin': {
        // Official LinkedIn Web Sharer
        const liUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonicalUrl)}`;
        const popup = window.open(
          liUrl,
          'li_share',
          'toolbar=0,status=0,resizable=1,width=600,height=600,top=100,left=100'
        );
        if (!popup || popup.closed || typeof popup.closed === 'undefined') {
          window.open(liUrl, '_blank', 'noopener,noreferrer');
        }
        return {
          success: true,
          platform: 'linkedin',
          canonicalUrl,
          action: 'opened',
          message: 'Opening LinkedIn share dialog...',
        };
      }

      case 'twitter': {
        // Official X / Twitter Web Intent with URL, text summary, and hashtags
        const tweetText = `${params.title}\n\n${params.summary}`;
        const twUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(canonicalUrl)}&text=${encodeURIComponent(tweetText)}&hashtags=${encodeURIComponent(hashtagsTwitterStr)}`;
        const popup = window.open(
          twUrl,
          'tw_share',
          'toolbar=0,status=0,resizable=1,width=600,height=450,top=100,left=100'
        );
        if (!popup || popup.closed || typeof popup.closed === 'undefined') {
          window.open(twUrl, '_blank', 'noopener,noreferrer');
        }
        return {
          success: true,
          platform: 'twitter',
          canonicalUrl,
          action: 'opened',
          message: 'Opening X (Twitter) post composer...',
        };
      }

      case 'whatsapp': {
        // WhatsApp Web & Mobile App Deep Link
        const text = `${params.title}\n\n${params.summary}\n\n${hashtagsTextStr}\n\n${canonicalUrl}`;
        const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
        window.open(waUrl, '_blank', 'noopener,noreferrer');
        return {
          success: true,
          platform: 'whatsapp',
          canonicalUrl,
          action: 'opened',
          message: 'Opening WhatsApp...',
        };
      }

      case 'telegram': {
        // Telegram Official Web & App Sharer
        const text = `${params.title}\n\n${params.summary}\n\n${hashtagsTextStr}`;
        const tgUrl = `https://t.me/share/url?url=${encodeURIComponent(canonicalUrl)}&text=${encodeURIComponent(text)}`;
        window.open(tgUrl, '_blank', 'noopener,noreferrer');
        return {
          success: true,
          platform: 'telegram',
          canonicalUrl,
          action: 'opened',
          message: 'Opening Telegram...',
        };
      }

      case 'email': {
        // Default Mail Client with Subject and Body
        const subject = `Sports Pulse: ${params.title}`;
        const body = `Hi,\n\nThought you would be interested in this story on Sports Pulse:\n\n${params.title}\n\n${params.summary}\n\nRead the full report at:\n${canonicalUrl}\n\n— Sports Pulse Global News Desk`;
        const mailtoUrl = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        window.location.href = mailtoUrl;
        return {
          success: true,
          platform: 'email',
          canonicalUrl,
          action: 'opened',
          message: 'Opening email client...',
        };
      }

      case 'copy': {
        // Direct canonical link copy with verification
        const copied = await copyToClipboard(canonicalUrl);
        if (copied) {
          return {
            success: true,
            platform: 'copy',
            canonicalUrl,
            action: 'copied',
            message: 'Link copied!',
          };
        } else {
          return {
            success: false,
            platform: 'copy',
            canonicalUrl,
            error: 'Could not copy link to clipboard',
            message: 'Failed to copy link. Please manually copy the URL.',
          };
        }
      }

      case 'native': {
        // Native Web Share API
        if (typeof navigator !== 'undefined' && navigator.share && typeof navigator.share === 'function') {
          try {
            await navigator.share({
              title: params.title,
              text: `${params.title}\n\n${params.summary}\n\n${hashtagsTextStr}`,
              url: canonicalUrl,
            });
            return {
              success: true,
              platform: 'native',
              canonicalUrl,
              action: 'native_shared',
              message: 'Shared successfully via device menu!',
            };
          } catch (err: any) {
            if (err?.name === 'AbortError') {
              // User cancelled the share dialog
              return {
                success: true,
                platform: 'native',
                canonicalUrl,
                message: 'Share cancelled',
              };
            }
            // Fallback to Copy Link
            await copyToClipboard(canonicalUrl);
            return {
              success: true,
              platform: 'native',
              canonicalUrl,
              action: 'fallback_copied',
              message: 'Link copied to clipboard!',
            };
          }
        } else {
          // Native share not supported, fallback to copy link
          await copyToClipboard(canonicalUrl);
          return {
            success: true,
            platform: 'native',
            canonicalUrl,
            action: 'fallback_copied',
            message: 'Link copied to clipboard! (System Share not supported in this browser)',
          };
        }
      }

      case 'instagram': {
        // Instagram does not provide an arbitrary web URL article sharer.
        // Copy the canonical article link and clearly notify the user so they can paste in Instagram Stories (Link Sticker), Bio, or DMs.
        await copyToClipboard(canonicalUrl);
        return {
          success: true,
          platform: 'instagram',
          canonicalUrl,
          action: 'copied',
          message: 'Copy the article link and share it on Instagram. Link copied to clipboard!',
        };
      }

      default:
        return {
          success: false,
          platform,
          canonicalUrl,
          message: `Unknown platform: ${platform}`,
        };
    }
  } catch (err: any) {
    console.error(`shareArticle error for ${platform}:`, err);
    return {
      success: false,
      platform,
      canonicalUrl,
      error: err?.message || 'Failed to complete share action',
      message: 'Unable to open sharing service. Please try copying the link instead.',
    };
  }
}

/**
 * Dynamically updates client-side DOM head Open Graph & Twitter meta tags
 * when an article is active in view.
 */
export function updateClientOpenGraphMeta(params: {
  title: string;
  slug: string;
  summary: string;
  imageUrl: string;
  category?: string;
  publishedAt?: string;
}) {
  if (typeof document === 'undefined') return;

  const canonicalUrl = getCanonicalArticleUrl(params.slug);
  const fullTitle = `${params.title} | Sports Pulse`;

  document.title = fullTitle;

  const setMeta = (attrName: string, attrVal: string, content: string) => {
    let el = document.querySelector(`meta[${attrName}="${attrVal}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attrName, attrVal);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  // Open Graph
  setMeta('property', 'og:type', 'article');
  setMeta('property', 'og:site_name', 'Sports Pulse');
  setMeta('property', 'og:title', fullTitle);
  setMeta('property', 'og:description', params.summary);
  setMeta('property', 'og:image', params.imageUrl);
  setMeta('property', 'og:url', canonicalUrl);

  // Twitter Cards
  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:site', '@SportsPulse');
  setMeta('name', 'twitter:title', fullTitle);
  setMeta('name', 'twitter:description', params.summary);
  setMeta('name', 'twitter:image', params.imageUrl);

  // Canonical link tag
  let canonicalLink = document.querySelector('link[rel="canonical"]');
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.setAttribute('href', canonicalUrl);
}
