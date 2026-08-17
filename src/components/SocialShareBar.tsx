import React, { useState, useRef, useEffect } from 'react';
import {
  Twitter,
  Facebook,
  Linkedin,
  Instagram,
  Share2,
  MessageCircle,
  Send,
  Mail,
  Copy,
  Check,
  MoreHorizontal,
  Sparkles,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import type { Article } from '../types';
import {
  shareArticle,
  getCanonicalArticleUrl,
  type SharePlatform,
  type ShareResult,
} from '../lib/share';

interface SocialShareBarProps {
  article: Article;
  variant?: 'inline' | 'compact' | 'expanded';
  showLabel?: boolean;
}

export const SocialShareBar: React.FC<SocialShareBarProps> = ({
  article,
  variant = 'inline',
  showLabel = true,
}) => {
  const [activePlatform, setActivePlatform] = useState<SharePlatform | null>(null);
  const [justCopied, setJustCopied] = useState<boolean>(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [instagramModalOpen, setInstagramModalOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const canonicalUrl = getCanonicalArticleUrl(article.slug);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleShare = async (e: React.MouseEvent, platform: SharePlatform) => {
    e.stopPropagation();
    setIsMoreOpen(false);
    setActivePlatform(platform);

    try {
      const result: ShareResult = await shareArticle(
        {
          title: article.title,
          slug: article.slug,
          imageUrl: article.imageUrl,
          summary: article.summary,
          category: article.category,
          tags: article.tags,
        },
        platform
      );

      if (platform === 'copy') {
        setJustCopied(true);
        setTimeout(() => setJustCopied(false), 2500);
      }

      if (platform === 'instagram') {
        setInstagramModalOpen(true);
      } else if (result.message) {
        showToast(result.message);
      }
    } catch (err: any) {
      console.error(`Share error on ${platform}:`, err);
      showToast('Could not complete share. Try copying the direct link.');
    } finally {
      setTimeout(() => setActivePlatform(null), 400);
    }
  };

  const isNativeShareAvailable =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function';

  return (
    <div className="relative inline-flex items-center" onClick={(e) => e.stopPropagation()}>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-slate-900/95 px-4 py-3 text-xs font-bold text-white shadow-2xl animate-fade-in border border-rose-500/50 backdrop-blur-xl">
          <Sparkles className="h-4 w-4 text-rose-400 shrink-0" />
          <span className="text-slate-100">{toastMessage}</span>
        </div>
      )}

      {/* Instagram Guide Modal */}
      {instagramModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-fade-in"
          onClick={() => setInstagramModalOpen(false)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-yellow-500 via-rose-500 to-purple-600 text-white shadow-md">
                <Instagram className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-black text-white">
                  Share on Instagram
                </h3>
                <p className="text-xs text-slate-400">
                  Direct article links on Instagram
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              Instagram does not allow websites to open a direct web share dialog. The canonical link has been{' '}
              <strong className="text-rose-400">copied to your clipboard</strong>!
            </p>

            <div className="rounded-xl bg-slate-950/80 p-3 border border-slate-800 text-[11px] space-y-1.5 mb-5 text-slate-300">
              <p className="font-bold text-slate-200">How to share on Instagram:</p>
              <ul className="list-disc pl-4 space-y-1 text-slate-400">
                <li>
                  <strong className="text-slate-300">Instagram Story:</strong> Add a photo &amp; paste this link via the <em>&quot;Link&quot;</em> sticker.
                </li>
                <li>
                  <strong className="text-slate-300">Direct Message:</strong> Paste the link in any chat or group.
                </li>
                <li>
                  <strong className="text-slate-300">Bio or Broadcast:</strong> Paste directly into your bio or channel.
                </li>
              </ul>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setInstagramModalOpen(false)}
                className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white transition"
              >
                Done
              </button>
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setInstagramModalOpen(false)}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-purple-600 px-4 py-2 text-xs font-bold text-white shadow-md hover:opacity-95 transition"
              >
                <span>Open Instagram</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Button Group Container */}
      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
        {showLabel && (
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1">
            <Share2 className="h-3.5 w-3.5 text-rose-500" />
            <span>Share:</span>
          </span>
        )}

        {/* 1. X / Twitter Button */}
        <button
          type="button"
          id={`share-twitter-${article.id}`}
          onClick={(e) => handleShare(e, 'twitter')}
          disabled={activePlatform === 'twitter'}
          className="group flex items-center gap-1.5 rounded-lg bg-slate-800/90 border border-slate-700/60 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white hover:border-slate-500 transition-all shadow-sm active:scale-95"
          title="Share to X / Twitter with verified headline, URL & hashtags"
        >
          {activePlatform === 'twitter' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
          ) : (
            <Twitter className="h-3.5 w-3.5 text-sky-400 group-hover:text-white transition-colors" />
          )}
          <span className={variant === 'compact' ? 'hidden' : 'hidden sm:inline'}>X</span>
        </button>

        {/* 2. Facebook Button */}
        <button
          type="button"
          id={`share-facebook-${article.id}`}
          onClick={(e) => handleShare(e, 'facebook')}
          disabled={activePlatform === 'facebook'}
          className="group flex items-center gap-1.5 rounded-lg bg-slate-800/90 border border-slate-700/60 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-[#1877F2] hover:text-white hover:border-[#1877F2] transition-all shadow-sm active:scale-95"
          title="Share to Facebook (opens official Facebook share dialog)"
        >
          {activePlatform === 'facebook' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1877F2] group-hover:text-white" />
          ) : (
            <Facebook className="h-3.5 w-3.5 text-[#1877F2] group-hover:text-white transition-colors" />
          )}
          <span className={variant === 'compact' ? 'hidden' : 'hidden sm:inline'}>Facebook</span>
        </button>

        {/* 3. LinkedIn Button */}
        <button
          type="button"
          id={`share-linkedin-${article.id}`}
          onClick={(e) => handleShare(e, 'linkedin')}
          disabled={activePlatform === 'linkedin'}
          className="group flex items-center gap-1.5 rounded-lg bg-slate-800/90 border border-slate-700/60 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-[#0A66C2] hover:text-white hover:border-[#0A66C2] transition-all shadow-sm active:scale-95"
          title="Share to LinkedIn (opens official LinkedIn share dialog)"
        >
          {activePlatform === 'linkedin' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0A66C2] group-hover:text-white" />
          ) : (
            <Linkedin className="h-3.5 w-3.5 text-[#0A66C2] group-hover:text-white transition-colors" />
          )}
          <span className={variant === 'compact' ? 'hidden' : 'hidden sm:inline'}>LinkedIn</span>
        </button>

        {/* 4. WhatsApp Button */}
        <button
          type="button"
          id={`share-whatsapp-${article.id}`}
          onClick={(e) => handleShare(e, 'whatsapp')}
          disabled={activePlatform === 'whatsapp'}
          className="group flex items-center gap-1.5 rounded-lg bg-slate-800/90 border border-slate-700/60 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-all shadow-sm active:scale-95"
          title="Share via WhatsApp"
        >
          {activePlatform === 'whatsapp' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400 group-hover:text-white" />
          ) : (
            <MessageCircle className="h-3.5 w-3.5 text-emerald-400 group-hover:text-white transition-colors" />
          )}
          <span className={variant === 'compact' ? 'hidden' : 'hidden sm:inline'}>WhatsApp</span>
        </button>

        {/* 5. Copy Link Button (Always Prominent & Fast) */}
        <button
          type="button"
          id={`share-copy-${article.id}`}
          onClick={(e) => handleShare(e, 'copy')}
          disabled={activePlatform === 'copy'}
          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all shadow-sm active:scale-95 ${
            justCopied
              ? 'bg-emerald-600/90 text-white border-emerald-500'
              : 'bg-slate-800/90 text-slate-300 border-slate-700/60 hover:bg-slate-700 hover:text-white'
          }`}
          title="Copy canonical article URL"
        >
          {justCopied ? (
            <>
              <Check className="h-3.5 w-3.5 text-white" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-slate-400" />
              <span className={variant === 'compact' ? 'hidden' : 'inline'}>Copy Link</span>
            </>
          )}
        </button>

        {/* 6. More Options Dropdown (Telegram, Instagram, Email, Native Mobile Share) */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            id={`share-more-${article.id}`}
            onClick={(e) => {
              e.stopPropagation();
              setIsMoreOpen(!isMoreOpen);
            }}
            className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-all shadow-sm border ${
              isMoreOpen
                ? 'bg-rose-600 text-white border-rose-500'
                : 'bg-slate-800/90 text-slate-300 border-slate-700/60 hover:bg-slate-700 hover:text-white'
            }`}
            title="More sharing destinations (Telegram, Instagram, Email, System Menu)"
          >
            <MoreHorizontal className="h-3.5 w-3.5 text-rose-400" />
          </button>

          {isMoreOpen && (
            <div className="absolute right-0 bottom-full sm:bottom-auto sm:top-full mb-2 sm:mb-0 sm:mt-2 z-50 w-64 rounded-xl border border-slate-700 bg-slate-900/98 p-1.5 shadow-2xl backdrop-blur-xl animate-fade-in text-slate-200">
              <div className="px-2 py-1.5 border-b border-slate-800 mb-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-rose-400">
                  Sports Pulse Direct Share
                </p>
                <p className="text-[11px] text-slate-400 truncate font-medium">
                  {article.title}
                </p>
              </div>

              <div className="space-y-0.5">
                {/* Native Device Share */}
                {isNativeShareAvailable && (
                  <button
                    type="button"
                    onClick={(e) => handleShare(e, 'native')}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-950/60 hover:text-rose-200 transition"
                  >
                    <Share2 className="h-4 w-4 text-rose-400" />
                    <span>System Share Menu</span>
                  </button>
                )}

                {/* Telegram */}
                <button
                  type="button"
                  onClick={(e) => handleShare(e, 'telegram')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-200 hover:bg-sky-600/20 hover:text-sky-300 transition"
                >
                  <Send className="h-4 w-4 text-sky-400" />
                  <span>Telegram</span>
                </button>

                {/* Instagram (Guided Link Flow) */}
                <button
                  type="button"
                  onClick={(e) => handleShare(e, 'instagram')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-200 hover:bg-pink-600/20 hover:text-pink-300 transition"
                >
                  <Instagram className="h-4 w-4 text-pink-400" />
                  <span>Instagram Story / DM</span>
                </button>

                {/* Email */}
                <button
                  type="button"
                  onClick={(e) => handleShare(e, 'email')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white transition"
                >
                  <Mail className="h-4 w-4 text-slate-400" />
                  <span>Email Article</span>
                </button>

                <div className="my-1 border-t border-slate-800" />

                {/* Copy Canonical URL direct */}
                <button
                  type="button"
                  onClick={(e) => handleShare(e, 'copy')}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition"
                >
                  <span className="flex items-center gap-2">
                    <Copy className="h-4 w-4 text-slate-400" />
                    <span>Copy Canonical Link</span>
                  </span>
                  {justCopied && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
