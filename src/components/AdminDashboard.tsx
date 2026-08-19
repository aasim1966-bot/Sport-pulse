import React, { useState, useEffect } from 'react';
import {
  X,
  RefreshCw,
  Zap,
  Pin,
  Trash2,
  Edit3,
  CheckCircle,
  AlertTriangle,
  Play,
  PlusCircle,
  ExternalLink,
  Shield,
  Activity,
  Layers,
  Sparkles,
  Search,
  Filter,
  Share2,
  Send,
  Check,
} from 'lucide-react';
import type { Article, AutomationStatus, SportCategory, TwitterSettings, TwitterTweetLog } from '../types';

interface AdminDashboardProps {
  isOpen: boolean;
  onClose: () => void;
  onRefreshData: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  isOpen,
  onClose,
  onRefreshData,
}) => {
  const [status, setStatus] = useState<AutomationStatus | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Edit Story State
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  
  // New AI Story Composer State
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [aiComposerTitle, setAiComposerTitle] = useState('');
  const [aiComposerContent, setAiComposerContent] = useState('');
  const [aiComposerSource, setAiComposerSource] = useState('Editorial Wire');
  const [aiComposerCategory, setAiComposerCategory] = useState<SportCategory>('Football');
  const [aiProcessing, setAiProcessing] = useState(false);

  // Twitter / X Automation State
  const [twitterSettings, setTwitterSettings] = useState<TwitterSettings>({
    autoTweetEnabled: false,
    tweetBreakingOnly: false,
    includeHashtags: true,
    includeLink: true,
    configured: false,
  });
  const [twitterLogs, setTwitterLogs] = useState<TwitterTweetLog[]>([]);
  const [twitterTesting, setTwitterTesting] = useState(false);
  const [twitterTestResult, setTwitterTestResult] = useState<{ connected: boolean; message: string } | null>(null);
  const [postingTweetArticleId, setPostingTweetArticleId] = useState<string | null>(null);
  const [tweetSuccessMsg, setTweetSuccessMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'articles' | 'twitter' | 'feeds' | 'logs'>('articles');

  const fetchDashboardData = () => {
    setLoading(true);
    Promise.all([
      fetch('/api/automation/status').then((r) => r.json()),
      fetch('/api/news?limit=100').then((r) => r.json()),
      fetch('/api/twitter/status').then((r) => r.json()).catch(() => null),
    ])
      .then(([statusData, newsData, twData]) => {
        setStatus(statusData);
        setArticles(newsData.articles || []);
        if (twData?.settings) {
          setTwitterSettings(twData.settings);
        } else if (statusData?.twitterSettings) {
          setTwitterSettings(statusData.twitterSettings);
        }
        if (twData?.logs) {
          setTwitterLogs(twData.logs);
        } else if (statusData?.twitterLogs) {
          setTwitterLogs(statusData.twitterLogs);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load admin data:', err);
        setLoading(false);
      });
  };

  useEffect(() => {
    if (isOpen) {
      fetchDashboardData();
    }
  }, [isOpen]);

  const handleUpdateTwitterSetting = async (key: keyof TwitterSettings, value: boolean) => {
    const updated = { ...twitterSettings, [key]: value };
    setTwitterSettings(updated);
    try {
      await fetch('/api/twitter/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [key]: value }),
      });
    } catch (e) {
      console.error('Failed to update Twitter settings:', e);
    }
  };

  const handleTestTwitterConnection = async () => {
    setTwitterTesting(true);
    setTwitterTestResult(null);
    try {
      const res = await fetch('/api/twitter/test', { method: 'POST' });
      const data = await res.json();
      setTwitterTestResult(data);
    } catch (e: any) {
      setTwitterTestResult({ connected: false, message: e?.message || 'Connection check failed.' });
    } finally {
      setTwitterTesting(false);
    }
  };

  const handlePostTweetForArticle = async (article: Article) => {
    setPostingTweetArticleId(article.id);
    setTweetSuccessMsg(null);
    try {
      const res = await fetch('/api/twitter/tweet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleId: article.id }),
      });
      const data = await res.json();
      if (data.mode === 'intent_fallback' && data.intentUrl) {
        window.open(data.intentUrl, '_blank');
        setTweetSuccessMsg(`Prepared tweet for "${article.title.substring(0, 30)}..." in X Intent.`);
      } else if (data.success) {
        setTweetSuccessMsg(`Successfully posted tweet to X: "${article.title.substring(0, 30)}..."`);
      } else {
        setTweetSuccessMsg(`Notice: ${data.error || 'Check X credentials'}`);
      }
      fetchDashboardData();
    } catch (e: any) {
      console.error('Failed to post tweet:', e);
      setTweetSuccessMsg('Error sending tweet request.');
    } finally {
      setPostingTweetArticleId(null);
      setTimeout(() => setTweetSuccessMsg(null), 5000);
    }
  };

  const handleManualTrigger = async () => {
    setTriggering(true);
    try {
      const res = await fetch('/api/automation/run', { method: 'POST' });
      const data = await res.json();
      fetchDashboardData();
      onRefreshData();
    } catch (e) {
      console.error('Manual trigger failed:', e);
    } finally {
      setTriggering(false);
    }
  };

  const handleToggleBreaking = async (art: Article) => {
    try {
      await fetch(`/api/admin/articles/${art.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isBreaking: !art.isBreaking }),
      });
      fetchDashboardData();
      onRefreshData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleTogglePin = async (art: Article) => {
    try {
      await fetch(`/api/admin/articles/${art.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPinned: !art.isPinned }),
      });
      fetchDashboardData();
      onRefreshData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteArticle = async (id: string) => {
    if (!confirm('Are you sure you want to remove this story?')) return;
    try {
      await fetch(`/api/admin/articles/${id}`, { method: 'DELETE' });
      fetchDashboardData();
      onRefreshData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveEdit = async () => {
    if (!editingArticle) return;
    try {
      await fetch(`/api/admin/articles/${editingArticle.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingArticle),
      });
      setEditingArticle(null);
      fetchDashboardData();
      onRefreshData();
    } catch (e) {
      console.error('Edit failed:', e);
    }
  };

  const handleAiRewriteAndCreate = async () => {
    if (!aiComposerTitle.trim()) return;
    setAiProcessing(true);
    try {
      const res = await fetch('/api/ai/rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: aiComposerTitle,
          content: aiComposerContent,
          source: aiComposerSource,
          categoryHint: aiComposerCategory,
        }),
      });
      const data = await res.json();
      if (data.success && data.article) {
        // Now publish story
        await fetch('/api/admin/articles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: data.article.headline,
            summary: data.article.summary,
            content: data.article.fullArticle,
            category: data.article.category,
            tags: data.article.tags,
            originalSource: aiComposerSource,
            isBreaking: data.article.isBreakingPriority,
          }),
        });

        setIsCreatingNew(false);
        setAiComposerTitle('');
        setAiComposerContent('');
        fetchDashboardData();
        onRefreshData();
      }
    } catch (e) {
      console.error('AI Rewrite & Publish failed:', e);
    } finally {
      setAiProcessing(false);
    }
  };

  if (!isOpen) return null;

  const filteredArticles = articles.filter((art) => {
    if (filterCategory !== 'All' && art.category !== filterCategory) return false;
    if (filterStatus === 'breaking' && !art.isBreaking) return false;
    if (filterStatus === 'pinned' && !art.isPinned) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        art.title.toLowerCase().includes(q) ||
        art.originalSource.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/90 backdrop-blur-md p-4 sm:p-6 lg:p-10 flex justify-center">
      <div className="relative w-full max-w-6xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl flex flex-col overflow-hidden max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-rose-600 p-2.5 text-white shadow-lg shadow-rose-950/50">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-black text-white">
                  Sports Pulse Admin Studio & Automation
                </h2>
                <span className="rounded bg-rose-950 border border-rose-800 px-2 py-0.5 text-[10px] font-bold text-rose-400">
                  CRON 15-MIN ENGINE
                </span>
                {twitterSettings.autoTweetEnabled && (
                  <span className="rounded bg-sky-950 border border-sky-800 px-2 py-0.5 text-[10px] font-bold text-sky-400 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-ping" />
                    X AUTO-POST ON
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Manage automated ingestion, Twitter/X distribution, editorial approvals, and AI workflows
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-950/90 px-6 pt-3 pb-0 text-xs font-bold overflow-x-auto">
          <button
            onClick={() => setActiveTab('articles')}
            className={`flex items-center gap-2 border-b-2 px-3 py-2.5 transition whitespace-nowrap ${
              activeTab === 'articles'
                ? 'border-rose-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Stories & Editorial ({filteredArticles.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('twitter')}
            className={`flex items-center gap-2 border-b-2 px-3 py-2.5 transition whitespace-nowrap ${
              activeTab === 'twitter'
                ? 'border-sky-500 text-sky-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Share2 className="h-4 w-4 text-sky-400" />
            <span className="flex items-center gap-1.5">
              Twitter / X Automation Hub
              {twitterSettings.autoTweetEnabled && (
                <span className="h-2 w-2 rounded-full bg-sky-400" />
              )}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('feeds')}
            className={`flex items-center gap-2 border-b-2 px-3 py-2.5 transition whitespace-nowrap ${
              activeTab === 'feeds'
                ? 'border-rose-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="h-4 w-4 text-emerald-400" />
            <span>Feed Sources ({status?.sources?.length || 12})</span>
          </button>

          <button
            onClick={() => setActiveTab('logs')}
            className={`flex items-center gap-2 border-b-2 px-3 py-2.5 transition whitespace-nowrap ${
              activeTab === 'logs'
                ? 'border-rose-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Zap className="h-4 w-4 text-amber-400" />
            <span>Audit & Execution Logs</span>
          </button>
        </div>

        {/* Global Feedback Banner */}
        {tweetSuccessMsg && (
          <div className="mx-6 mt-4 rounded-xl bg-sky-950/80 border border-sky-800 p-3 text-xs text-sky-200 flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-sky-400" />
              <span>{tweetSuccessMsg}</span>
            </div>
            <button
              onClick={() => setTweetSuccessMsg(null)}
              className="text-sky-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Dashboard Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Top Metric Cards */}
          {status && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <span className="text-[11px] font-bold uppercase text-slate-400">
                  Total Stories Published
                </span>
                <p className="font-display text-2xl font-black text-white mt-1">
                  {status.totalStoriesPublished}
                </p>
                <span className="text-[10px] text-emerald-400 font-semibold">
                  ✓ Verified & AI Rewritten
                </span>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <span className="text-[11px] font-bold uppercase text-slate-400">
                  Duplicate / Rejected
                </span>
                <p className="font-display text-2xl font-black text-rose-400 mt-1">
                  {status.totalStoriesRejected}
                </p>
                <div className="flex flex-col text-[10px] text-slate-400 font-medium mt-1">
                  <span>Duplicates: {status.totalStoriesRejectedDuplicate}</span>
                  <span>Old: {status.totalStoriesRejectedOld}</span>
                  <span>Invalid Date: {status.totalStoriesInvalidDate}</span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <span className="text-[11px] font-bold uppercase text-slate-400">
                  Twitter / X Automation
                </span>
                <p className="font-display text-2xl font-black text-sky-400 mt-1 flex items-center gap-1.5">
                  {twitterSettings.autoTweetEnabled ? 'Active' : 'Standby'}
                </p>
                <span className="text-[10px] text-slate-400">
                  {twitterSettings.tweetBreakingOnly ? 'Breaking news only' : 'All ingested stories'}
                </span>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <span className="text-[11px] font-bold uppercase text-slate-400">
                  Scheduler Engine
                </span>
                <p className="font-display text-2xl font-black text-white mt-1">
                  Every 15 min
                </p>
                <div className="flex flex-col text-[10px] mt-1 gap-0.5">
                  <span className="text-emerald-400 font-semibold">
                    Last Sync: {status.lastSuccessfulRun ? new Date(status.lastSuccessfulRun).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'Active'}
                  </span>
                  <span className="text-amber-400 font-medium">
                    Next: {status.nextScheduledTime ? new Date(status.nextScheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'In 15m'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1: STORIES & EDITORIAL */}
          {activeTab === 'articles' && (
            <div className="space-y-6 animate-in fade-in">
              {/* Action Bar: Manual Trigger & New Story Composer */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950/60 p-4 rounded-xl border border-slate-800">
                <div className="flex items-center gap-3">
                  <button
                    id="admin-manual-ingest-btn"
                    onClick={handleManualTrigger}
                    disabled={triggering}
                    className="flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50 transition shadow-md shadow-rose-950/40"
                  >
                    <RefreshCw className={`h-4 w-4 ${triggering ? 'animate-spin' : ''}`} />
                    <span>{triggering ? 'Running News Sync...' : 'Run News Sync Now'}</span>
                  </button>

                  <button
                    onClick={() => setIsCreatingNew(!isCreatingNew)}
                    className="flex items-center gap-1.5 rounded-lg bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700 transition border border-slate-700"
                  >
                    <PlusCircle className="h-4 w-4 text-rose-400" />
                    <span>{isCreatingNew ? 'Close Composer' : 'Compose with AI Assistant'}</span>
                  </button>
                </div>

                <div className="text-xs text-slate-400 flex items-center gap-2">
                  <span>Last Successful Sync:</span>
                  <span className="text-emerald-400 font-semibold bg-emerald-950/40 border border-emerald-800/60 px-2 py-0.5 rounded">
                    {status?.lastSuccessfulRun
                      ? new Date(status.lastSuccessfulRun).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                      : status?.lastRunTime
                      ? new Date(status.lastRunTime).toLocaleTimeString()
                      : 'Just now'}
                  </span>
                </div>
              </div>

              {/* AI Story Composer Drawer */}
              {isCreatingNew && (
                <div className="rounded-xl border border-rose-500/30 bg-slate-950 p-5 space-y-4 shadow-lg animate-in fade-in">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Sparkles className="h-4 w-4 text-rose-400" />
                    <span>AI Sports News Processing Studio</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="md:col-span-2">
                      <label className="text-xs font-semibold text-slate-300 block mb-1">
                        Raw Headline or Breaking News Hook *
                      </label>
                      <input
                        type="text"
                        value={aiComposerTitle}
                        onChange={(e) => setAiComposerTitle(e.target.value)}
                        placeholder="e.g. Manchester City agree £80m fee for new midfielder"
                        className="w-full rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-rose-500"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1">
                        Sport Category
                      </label>
                      <select
                        value={aiComposerCategory}
                        onChange={(e) => setAiComposerCategory(e.target.value as SportCategory)}
                        className="w-full rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-rose-500"
                      >
                        <option value="Football">Football / Soccer</option>
                        <option value="Cricket">Cricket</option>
                        <option value="Basketball">Basketball</option>
                        <option value="American Football">American Football</option>
                        <option value="Tennis">Tennis</option>
                        <option value="Motorsport">Motorsport</option>
                        <option value="Baseball">Baseball</option>
                        <option value="Athletics">Athletics</option>
                        <option value="Other Sports">Other Sports</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">
                      Verified Dispatch Notes / Raw Article Snippet
                    </label>
                    <textarea
                      value={aiComposerContent}
                      onChange={(e) => setAiComposerContent(e.target.value)}
                      placeholder="Paste press release details, match stats, or factual notes..."
                      rows={3}
                      className="w-full rounded-lg bg-slate-900 border border-slate-800 p-3 text-sm text-white focus:outline-none focus:border-rose-500"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setIsCreatingNew(false)}
                      className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleAiRewriteAndCreate}
                      disabled={aiProcessing || !aiComposerTitle.trim()}
                      className="flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50 transition"
                    >
                      <Sparkles className={`h-4 w-4 ${aiProcessing ? 'animate-spin' : ''}`} />
                      <span>{aiProcessing ? 'Rewriting with Gemini AI...' : 'Rewrite & Publish Story'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Articles Management Table */}
              <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      Published & Processed News Stories ({filteredArticles.length})
                    </h3>
                    <p className="text-xs text-slate-400">
                      Control breaking news alerts, priority pins, category classifications, and instant X / Twitter syndication
                    </p>
                  </div>

                  {/* Filters */}
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      placeholder="Filter stories..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-1 text-xs text-white placeholder-slate-400"
                    />

                    <select
                      value={filterCategory}
                      onChange={(e) => setFilterCategory(e.target.value)}
                      className="rounded-lg bg-slate-900 border border-slate-800 px-2 py-1 text-xs text-slate-300"
                    >
                      <option value="All">All Categories</option>
                      <option value="Football">Football</option>
                      <option value="Cricket">Cricket</option>
                      <option value="Basketball">Basketball</option>
                      <option value="American Football">American Football</option>
                      <option value="Tennis">Tennis</option>
                      <option value="Motorsport">Motorsport</option>
                      <option value="Baseball">Baseball</option>
                      <option value="Athletics">Athletics</option>
                      <option value="Other Sports">Other Sports</option>
                    </select>
                  </div>
                </div>

                {/* Stories Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="p-3">Headline / Source</th>
                        <th className="p-3">Category</th>
                        <th className="p-3 text-center">Breaking</th>
                        <th className="p-3 text-center">Pinned</th>
                        <th className="p-3 text-center">Views</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-slate-200">
                      {filteredArticles.map((art) => (
                        <tr key={art.id} className="hover:bg-slate-900/50 transition">
                          <td className="p-3 max-w-sm">
                            <p className="font-semibold text-white truncate">{art.title}</p>
                            <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                              <span>{art.originalSource}</span>
                              <span>•</span>
                              <span>{new Date(art.publishedAt).toLocaleDateString()}</span>
                            </div>
                          </td>

                          <td className="p-3">
                            <span className="rounded bg-slate-900 border border-slate-800 px-2 py-0.5 text-[10px] font-bold text-rose-400 uppercase">
                              {art.category}
                            </span>
                          </td>

                          <td className="p-3 text-center">
                            <button
                              onClick={() => handleToggleBreaking(art)}
                              className={`rounded px-2 py-0.5 text-[10px] font-bold transition ${
                                art.isBreaking
                                  ? 'bg-rose-600 text-white shadow-sm animate-pulse'
                                  : 'bg-slate-900 text-slate-400 hover:text-white'
                              }`}
                            >
                              {art.isBreaking ? 'ACTIVE' : 'Off'}
                            </button>
                          </td>

                          <td className="p-3 text-center">
                            <button
                              onClick={() => handleTogglePin(art)}
                              className={`rounded p-1 transition ${
                                art.isPinned
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'text-slate-400 hover:text-white'
                              }`}
                              title="Pin / Unpin story"
                            >
                              <Pin className="h-3.5 w-3.5" />
                            </button>
                          </td>

                          <td className="p-3 text-center font-mono text-slate-300">
                            {art.views}
                          </td>

                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Quick Tweet on X */}
                              <button
                                onClick={() => handlePostTweetForArticle(art)}
                                disabled={postingTweetArticleId === art.id}
                                className="rounded bg-sky-950 border border-sky-800/80 p-1.5 text-sky-400 hover:bg-sky-900 hover:text-white transition disabled:opacity-50"
                                title="Post / Share to Twitter/X"
                              >
                                <Share2 className={`h-3.5 w-3.5 ${postingTweetArticleId === art.id ? 'animate-spin' : ''}`} />
                              </button>

                              <button
                                onClick={() => setEditingArticle(art)}
                                className="rounded bg-slate-900 p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white transition"
                                title="Edit Headline & Article"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>

                              <button
                                onClick={() => handleDeleteArticle(art.id)}
                                className="rounded bg-slate-900 p-1.5 text-rose-400 hover:bg-rose-950 transition"
                                title="Delete Article"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TWITTER / X AUTOMATION HUB */}
          {activeTab === 'twitter' && (
            <div className="space-y-6 animate-in fade-in">
              {/* Twitter Header Card */}
              <div className="rounded-xl border border-sky-900/60 bg-gradient-to-r from-slate-950 via-slate-900 to-sky-950/40 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-sky-500 p-3 text-white shadow-lg shadow-sky-950/60">
                      <Share2 className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                        Twitter / X Automated Social Syndication
                        {twitterSettings.autoTweetEnabled ? (
                          <span className="rounded-full bg-emerald-500/20 border border-emerald-500/50 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                            ● AUTOMATION LIVE
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-400">
                            STANDBY (MANUAL ONLY)
                          </span>
                        )}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Automatically post verified sports news, breaking alerts, hashtags, and deep links to Twitter / X on ingestion.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleTestTwitterConnection}
                    disabled={twitterTesting}
                    className="flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-500 disabled:opacity-50 transition shadow-md shadow-sky-950/50"
                  >
                    <Send className={`h-3.5 w-3.5 ${twitterTesting ? 'animate-spin' : ''}`} />
                    <span>{twitterTesting ? 'Testing Connection...' : 'Test X Connection'}</span>
                  </button>
                </div>

                {/* Test Result Message */}
                {twitterTestResult && (
                  <div
                    className={`rounded-lg p-3 text-xs border ${
                      twitterTestResult.connected
                        ? 'bg-emerald-950/60 border-emerald-800 text-emerald-300'
                        : 'bg-amber-950/60 border-amber-800 text-amber-300'
                    }`}
                  >
                    <div className="font-semibold flex items-center gap-2">
                      {twitterTestResult.connected ? (
                        <CheckCircle className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-amber-400" />
                      )}
                      <span>{twitterTestResult.connected ? 'Connected to Twitter API' : 'Connection Status Note'}</span>
                    </div>
                    <p className="mt-1 text-[11px] opacity-90">{twitterTestResult.message}</p>
                  </div>
                )}
              </div>

              {/* Automation Switches & Rules */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Switch 1: Auto-Tweet on Ingestion */}
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 flex items-center justify-between">
                  <div className="space-y-1 pr-4">
                    <span className="font-bold text-sm text-white block">
                      Auto-Tweet on Ingestion
                    </span>
                    <p className="text-xs text-slate-400">
                      When the 15-minute engine publishes new verified stories, immediately tweet them to X.
                    </p>
                  </div>
                  <button
                    onClick={() => handleUpdateTwitterSetting('autoTweetEnabled', !twitterSettings.autoTweetEnabled)}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      twitterSettings.autoTweetEnabled ? 'bg-sky-500' : 'bg-slate-800'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        twitterSettings.autoTweetEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Switch 2: Breaking News Only Filter */}
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 flex items-center justify-between">
                  <div className="space-y-1 pr-4">
                    <span className="font-bold text-sm text-white block">
                      Breaking News Priority Only
                    </span>
                    <p className="text-xs text-slate-400">
                      Only post high-priority breaking news stories to avoid high tweet volume.
                    </p>
                  </div>
                  <button
                    onClick={() => handleUpdateTwitterSetting('tweetBreakingOnly', !twitterSettings.tweetBreakingOnly)}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      twitterSettings.tweetBreakingOnly ? 'bg-rose-500' : 'bg-slate-800'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        twitterSettings.tweetBreakingOnly ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Switch 3: Smart Hashtags */}
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 flex items-center justify-between">
                  <div className="space-y-1 pr-4">
                    <span className="font-bold text-sm text-white block">
                      Include Relevant Hashtags
                    </span>
                    <p className="text-xs text-slate-400">
                      Auto-generate sport-specific hashtags (e.g. #PremierLeague, #Cricket, #F1, #SportsPulse).
                    </p>
                  </div>
                  <button
                    onClick={() => handleUpdateTwitterSetting('includeHashtags', !twitterSettings.includeHashtags)}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      twitterSettings.includeHashtags ? 'bg-sky-500' : 'bg-slate-800'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        twitterSettings.includeHashtags ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Switch 4: Direct Links */}
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 flex items-center justify-between">
                  <div className="space-y-1 pr-4">
                    <span className="font-bold text-sm text-white block">
                      Include Canonical Story Link
                    </span>
                    <p className="text-xs text-slate-400">
                      Append the full article URL so followers can read the full report directly on Sports Pulse.
                    </p>
                  </div>
                  <button
                    onClick={() => handleUpdateTwitterSetting('includeLink', !twitterSettings.includeLink)}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      twitterSettings.includeLink ? 'bg-sky-500' : 'bg-slate-800'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        twitterSettings.includeLink ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Recent Tweet Automation Dispatch Logs */}
              <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden space-y-3 p-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <h4 className="font-display text-sm font-bold text-white uppercase tracking-wider">
                      Recent Automated & Dispatched Tweets ({twitterLogs.length})
                    </h4>
                    <p className="text-xs text-slate-400">
                      Live audit log of all automated tweets sent to Twitter / X
                    </p>
                  </div>
                  <button
                    onClick={fetchDashboardData}
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Refresh Logs</span>
                  </button>
                </div>

                {twitterLogs.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    <Share2 className="h-8 w-8 mx-auto mb-2 text-slate-400" />
                    <p className="font-bold text-slate-400">No tweets dispatched yet</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Turn on "Auto-Tweet on Ingestion" above or click the share button on any story to tweet now.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-80 overflow-y-auto">
                    {twitterLogs.map((tLog) => (
                      <div
                        key={tLog.id}
                        className="rounded-lg bg-slate-900/60 border border-slate-800 p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                                tLog.status === 'posted'
                                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                  : tLog.status === 'intent_ready'
                                  ? 'bg-sky-950 text-sky-300 border border-sky-800'
                                  : 'bg-rose-950 text-rose-300 border border-rose-800'
                              }`}
                            >
                              {tLog.status === 'posted' ? '✓ Posted to X' : tLog.status === 'intent_ready' ? 'X Intent' : 'Failed'}
                            </span>
                            <span className="font-semibold text-slate-200">
                              {tLog.articleTitle}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400">
                            {new Date(tLog.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 font-mono bg-slate-950/80 p-2 rounded border border-slate-800/80">
                          {tLog.tweetText}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: FEED HEALTH MONITOR */}
          {activeTab === 'feeds' && status?.sources && (
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Activity className="h-4 w-4 text-emerald-400" />
                  Live Ingestion Feed Health ({status.sources.length} Sources)
                </h3>
                <span className="text-[11px] text-slate-400">Resilient multi-feed architecture</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {status.sources.map((src) => (
                  <div
                    key={src.id}
                    className="flex items-center justify-between rounded-lg bg-slate-900/80 border border-slate-800/80 p-2.5 text-xs"
                  >
                    <div className="overflow-hidden pr-2">
                      <p className="font-bold text-slate-200 truncate">{src.name}</p>
                      <span className="text-[10px] text-slate-400 uppercase">{src.category}</span>
                    </div>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                        src.status === 'healthy'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : 'bg-rose-950 text-rose-300 border border-rose-800'
                      }`}
                    >
                      {src.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: AUDIT LOGS */}
          {activeTab === 'logs' && status?.recentLogs && (
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3 animate-in fade-in">
              <h3 className="font-display text-sm font-bold text-white uppercase tracking-wider">
                Recent Automation Execution History
              </h3>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {status.recentLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between rounded-lg bg-slate-900/50 px-3 py-2 text-xs border border-slate-800/60"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          log.status === 'success'
                            ? 'bg-emerald-950 text-emerald-300'
                            : 'bg-amber-950 text-amber-300'
                        }`}
                      >
                        {log.status}
                      </span>
                      <span className="text-slate-300 font-mono text-[11px]">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                      <span className="text-slate-400 text-[11px]">
                        Checked {log.sourcesChecked} sources • Found {log.storiesFound} • Published {log.storiesPublished} • Rejected {log.storiesRejected}
                      </span>
                    </div>
                    <span className="text-slate-400 text-[10px]">{log.durationMs}ms</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Edit Article Modal */}
        {editingArticle && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="font-display text-base font-bold text-white">
                  Edit Story: {editingArticle.id}
                </h3>
                <button
                  onClick={() => setEditingArticle(null)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    Headline
                  </label>
                  <input
                    type="text"
                    value={editingArticle.title}
                    onChange={(e) =>
                      setEditingArticle({ ...editingArticle, title: e.target.value })
                    }
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 p-2 text-sm text-white focus:border-rose-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">
                      Category
                    </label>
                    <select
                      value={editingArticle.category}
                      onChange={(e) =>
                        setEditingArticle({
                          ...editingArticle,
                          category: e.target.value as SportCategory,
                        })
                      }
                      className="w-full rounded-lg bg-slate-950 border border-slate-800 p-2 text-sm text-white"
                    >
                      <option value="Football">Football</option>
                      <option value="Cricket">Cricket</option>
                      <option value="Basketball">Basketball</option>
                      <option value="American Football">American Football</option>
                      <option value="Tennis">Tennis</option>
                      <option value="Motorsport">Motorsport</option>
                      <option value="Baseball">Baseball</option>
                      <option value="Athletics">Athletics</option>
                      <option value="Other Sports">Other Sports</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">
                      Image URL (Legal/Unsplash)
                    </label>
                    <input
                      type="text"
                      value={editingArticle.imageUrl}
                      onChange={(e) =>
                        setEditingArticle({ ...editingArticle, imageUrl: e.target.value })
                      }
                      className="w-full rounded-lg bg-slate-950 border border-slate-800 p-2 text-sm text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    AI Summary
                  </label>
                  <textarea
                    value={editingArticle.summary}
                    onChange={(e) =>
                      setEditingArticle({ ...editingArticle, summary: e.target.value })
                    }
                    rows={2}
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 p-2 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    Full Article Prose
                  </label>
                  <textarea
                    value={editingArticle.content}
                    onChange={(e) =>
                      setEditingArticle({ ...editingArticle, content: e.target.value })
                    }
                    rows={5}
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 p-2 text-sm text-white font-mono text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-800 pt-3">
                <button
                  onClick={() => setEditingArticle(null)}
                  className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-bold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
