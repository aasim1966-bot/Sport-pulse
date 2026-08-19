import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { db } from "./server/db.js";
import { newsIngestionEngine } from "./server/ingestion.js";
import { processAndRewriteSportsNews } from "./server/gemini.js";
import {
  getTwitterAutomationSettings,
  postArticleToTwitter,
  testTwitterConnection,
  formatTweetForArticle,
} from "./server/twitter.js";
import type { Article, SportCategory } from "./src/types.js";

function escapeHtml(str: string): string {
  return (str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function injectOpenGraphTags(rawHtml: string, article: Article, canonicalUrl: string): string {
  const pageTitle = `${escapeHtml(article.title)} | Sports Pulse`;
  const pageDesc = escapeHtml(article.summary || article.content.substring(0, 160));
  const pageImage = escapeHtml(article.imageUrl);
  const cleanCanonical = escapeHtml(canonicalUrl);

  const ogTags = `
    <!-- Dynamic Open Graph & Twitter Cards for Sports Pulse Article -->
    <title>${pageTitle}</title>
    <meta name="description" content="${pageDesc}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Sports Pulse" />
    <meta property="og:title" content="${pageTitle}" />
    <meta property="og:description" content="${pageDesc}" />
    <meta property="og:image" content="${pageImage}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:url" content="${cleanCanonical}" />
    <meta property="article:published_time" content="${article.publishedAt}" />
    <meta property="article:section" content="${escapeHtml(article.category)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@SportsPulse" />
    <meta name="twitter:title" content="${pageTitle}" />
    <meta name="twitter:description" content="${pageDesc}" />
    <meta name="twitter:image" content="${pageImage}" />
    <link rel="canonical" href="${cleanCanonical}" />
  `;

  let html = rawHtml;
  html = html.replace(/<title>.*?<\/title>/is, "");
  html = html.replace(/<meta\s+property=["']og:.*?["'].*?>/gis, "");
  html = html.replace(/<meta\s+name=["']twitter:.*?["'].*?>/gis, "");
  html = html.replace(/<meta\s+name=["']description["'].*?>/gis, "");
  html = html.replace(/<link\s+rel=["']canonical["'].*?>/gis, "");

  return html.replace("</head>", `${ogTags}\n  </head>`);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Health check endpoint
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      name: "Sports Pulse",
      tagline: "Every Game. Every Moment.",
      time: new Date().toISOString(),
    });
  });

  // News listing endpoint with search, category, tag, breaking, pagination filters
  app.get("/api/news", (req, res) => {
    try {
      const category = req.query.category as SportCategory | "All" | undefined;
      const search = req.query.search as string | undefined;
      const tag = req.query.tag as string | undefined;
      const isBreakingStr = req.query.isBreaking as string | undefined;
      const status = req.query.status as "published" | "pending" | "rejected" | undefined;
      const limitStr = req.query.limit as string | undefined;

      const isBreaking =
        isBreakingStr === "true" ? true : isBreakingStr === "false" ? false : undefined;
      const limit = limitStr ? parseInt(limitStr, 10) : undefined;

      const articles = db.getArticles({
        category,
        search,
        tag,
        isBreaking,
        status,
        limit,
      });

      res.json({
        total: articles.length,
        articles,
      });
    } catch (err) {
      console.error("GET /api/news error:", err);
      res.status(500).json({ error: "Failed to fetch articles" });
    }
  });

  // Single article view
  app.get("/api/news/:slug", (req, res) => {
    try {
      const { slug } = req.params;
      const article = db.getArticleBySlug(slug);

      if (!article) {
        return res.status(404).json({ error: "Article not found" });
      }

      // Record view
      db.incrementViews(article.id);

      // Fetch related articles (same category or shared tags, strictly excluding current article)
      const allCategory = db.getArticles({ category: article.category });
      const normCurrentTitle = (article.title || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const relatedSeen = new Set<string>();

      const related: Article[] = [];
      for (const a of allCategory) {
        if (a.id === article.id || a.slug === article.slug) continue;
        const normTitle = (a.title || "").toLowerCase().replace(/[^a-z0-9]/g, "");
        if (normTitle === normCurrentTitle) continue;
        if (relatedSeen.has(normTitle) || relatedSeen.has(a.id)) continue;
        relatedSeen.add(normTitle);
        relatedSeen.add(a.id);
        related.push(a);
        if (related.length >= 4) break;
      }

      // Find previous and next articles in chronological feed
      const allPublished = db.getArticles();
      const currentIndex = allPublished.findIndex((a) => a.id === article.id);
      const prev = currentIndex > 0 ? allPublished[currentIndex - 1] : null;
      const next =
        currentIndex >= 0 && currentIndex < allPublished.length - 1
          ? allPublished[currentIndex + 1]
          : null;

      res.json({
        article,
        related,
        prev: prev ? { slug: prev.slug, title: prev.title, category: prev.category, imageUrl: prev.imageUrl } : null,
        next: next ? { slug: next.slug, title: next.title, category: next.category, imageUrl: next.imageUrl } : null,
      });
    } catch (err) {
      console.error("GET /api/news/:slug error:", err);
      res.status(500).json({ error: "Failed to fetch article" });
    }
  });

  // Like an article
  app.post("/api/articles/:id/like", (req, res) => {
    try {
      const { id } = req.params;
      const newLikes = db.incrementLikes(id);
      res.json({ success: true, likes: newLikes });
    } catch (err) {
      res.status(500).json({ error: "Failed to like article" });
    }
  });

  // Live Scores and Match Center
  app.get("/api/scores", (_req, res) => {
    try {
      const matches = db.getLiveMatches();
      res.json({ matches });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch scores" });
    }
  });

  // Standings / League tables
  app.get("/api/standings", (_req, res) => {
    try {
      const standings = db.getStandings();
      res.json({ standings });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch standings" });
    }
  });

  // Trending stories
  app.get("/api/trending", (_req, res) => {
    try {
      const all = db.getArticles();
      // Sort by engagement metric: views * 1 + likes * 5
      const trending = [...all]
        .sort((a, b) => (b.views + b.likes * 5) - (a.views + a.likes * 5))
        .slice(0, 6);

      res.json({ trending });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch trending articles" });
    }
  });

  // Automation Status & Logs
  app.get("/api/automation/status", (_req, res) => {
    try {
      const status = newsIngestionEngine.getStatus();
      res.json(status);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch automation status" });
    }
  });

  // Trigger Manual Ingestion / Run News Sync Now
  app.post("/api/automation/run", async (_req, res) => {
    try {
      const result = await newsIngestionEngine.runIngestionCycle("manual");
      res.json({ success: true, log: result, message: "News sync completed successfully" });
    } catch (err) {
      res.status(500).json({ error: "Failed to run ingestion cycle", details: (err as Error).message });
    }
  });

  app.post("/api/automation/sync", async (_req, res) => {
    try {
      const result = await newsIngestionEngine.runIngestionCycle("manual");
      res.json({ success: true, log: result, message: "News sync completed successfully" });
    } catch (err) {
      res.status(500).json({ error: "Failed to run news sync", details: (err as Error).message });
    }
  });

  // Twitter / X Automation & Social Distribution Endpoints
  app.get("/api/twitter/status", (_req, res) => {
    try {
      const settings = getTwitterAutomationSettings();
      const logs = db.getTwitterLogs(25);
      res.json({
        configured: settings.configured,
        settings,
        logs,
      });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch Twitter status", details: (err as Error).message });
    }
  });

  app.post("/api/twitter/settings", (req, res) => {
    try {
      const { autoTweetEnabled, tweetBreakingOnly, includeHashtags, includeLink } = req.body;
      db.updateTwitterSettings({
        ...(autoTweetEnabled !== undefined && { autoTweetEnabled: Boolean(autoTweetEnabled) }),
        ...(tweetBreakingOnly !== undefined && { tweetBreakingOnly: Boolean(tweetBreakingOnly) }),
        ...(includeHashtags !== undefined && { includeHashtags: Boolean(includeHashtags) }),
        ...(includeLink !== undefined && { includeLink: Boolean(includeLink) }),
      });
      res.json({ success: true, settings: getTwitterAutomationSettings() });
    } catch (err) {
      res.status(500).json({ error: "Failed to update Twitter settings", details: (err as Error).message });
    }
  });

  app.post("/api/twitter/test", async (_req, res) => {
    try {
      const result = await testTwitterConnection();
      res.json(result);
    } catch (err) {
      res.status(500).json({ connected: false, message: (err as Error).message });
    }
  });

  app.post("/api/twitter/tweet", async (req, res) => {
    try {
      const { articleId, customText } = req.body;
      if (!articleId) {
        return res.status(400).json({ error: "articleId is required to post a tweet." });
      }

      const article = db.getArticleById(articleId);
      if (!article) {
        return res.status(404).json({ error: "Article not found." });
      }

      const result = await postArticleToTwitter(article, { customText, isAutomated: false });
      res.json(result);
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message });
    }
  });

  app.get("/api/twitter/preview/:articleId", (req, res) => {
    try {
      const { articleId } = req.params;
      const article = db.getArticleById(articleId) || db.getArticleBySlug(articleId);
      if (!article) {
        return res.status(404).json({ error: "Article not found." });
      }

      const settings = getTwitterAutomationSettings();
      const tweetText = formatTweetForArticle(article, {
        includeHashtags: settings.includeHashtags,
        includeLink: settings.includeLink,
      });

      res.json({
        articleId: article.id,
        tweetText,
        characterCount: tweetText.length,
        intentUrl: `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`,
      });
    } catch (err) {
      res.status(500).json({ error: "Failed to generate tweet preview" });
    }
  });

  // Admin: AI Processing Studio Helper (transform raw text or URL)
  app.post("/api/ai/rewrite", async (req, res) => {
    try {
      const { title, content, source, url, categoryHint } = req.body;
      if (!title) {
        return res.status(400).json({ error: "Title is required for rewriting" });
      }

      const rewritten = await processAndRewriteSportsNews({
        title,
        content: content || title,
        source: source || "Editorial Ingestion",
        url: url || "https://sportpulse.network",
        categoryHint,
      });

      res.json({ success: true, article: rewritten });
    } catch (err) {
      res.status(500).json({ error: "AI Rewrite failed", details: (err as Error).message });
    }
  });

  // Admin: Create article manually
  app.post("/api/admin/articles", (req, res) => {
    try {
      const {
        title,
        summary,
        content,
        category,
        tags,
        imageUrl,
        imageAlt,
        imageCredit,
        originalSource,
        originalUrl,
        isBreaking,
        isPinned,
        priority,
      } = req.body;

      if (!title || !content || !category) {
        return res.status(400).json({ error: "Title, content, and category are required." });
      }

      const uniqueId = `sp-admin-${Date.now()}`;
      const slug = title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .slice(0, 60) + `-${Date.now().toString().slice(-4)}`;

      const article: Article = {
        id: uniqueId,
        slug,
        title,
        summary: summary || title,
        content,
        category: category as SportCategory,
        tags: Array.isArray(tags) ? tags : [category],
        imageUrl: imageUrl || "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=80",
        imageAlt: imageAlt || title,
        imageCredit: imageCredit || "Sports Pulse Editorial",
        originalSource: originalSource || "Sports Pulse Wire",
        originalUrl: originalUrl || "https://sportspulse.network",
        publishedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ingestedAt: new Date().toISOString(),
        readTimeMinutes: Math.max(2, Math.ceil(content.length / 400)),
        isBreaking: Boolean(isBreaking),
        isPinned: Boolean(isPinned),
        priority: priority || "medium",
        status: "published",
        views: 0,
        likes: 0,
        teamsOrAthletes: [],
        aiProcessed: false,
      };

      db.addArticle(article);
      res.status(201).json({ success: true, article });
    } catch (err) {
      res.status(500).json({ error: "Failed to create article" });
    }
  });

  // Admin: Update article
  app.put("/api/admin/articles/:id", (req, res) => {
    try {
      const { id } = req.params;
      const updated = db.updateArticle(id, req.body);
      if (!updated) {
        return res.status(404).json({ error: "Article not found" });
      }
      res.json({ success: true, article: updated });
    } catch (err) {
      res.status(500).json({ error: "Failed to update article" });
    }
  });

  // Admin: Delete article
  app.delete("/api/admin/articles/:id", (req, res) => {
    try {
      const { id } = req.params;
      const deleted = db.deleteArticle(id);
      if (!deleted) {
        return res.status(404).json({ error: "Article not found" });
      }
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete article" });
    }
  });

  // SEO: RSS 2.0 XML Feed
  app.get("/api/rss", (_req, res) => {
    try {
      const articles = db.getArticles({ limit: 30 });
      const siteUrl = process.env.APP_URL || "https://sportspulse.network";

      const itemsXml = articles
        .map(
          (a) => `
    <item>
      <title><![CDATA[${a.title}]]></title>
      <link>${siteUrl}/#article/${a.slug}</link>
      <guid isPermaLink="false">${a.id}</guid>
      <pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate>
      <category><![CDATA[${a.category}]]></category>
      <description><![CDATA[${a.summary}]]></description>
      <enclosure url="${a.imageUrl}" type="image/jpeg" length="0" />
      <source url="${a.originalUrl}">${a.originalSource}</source>
    </item>`
        )
        .join("");

      const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Sports Pulse - Every Game. Every Moment.</title>
    <link>${siteUrl}</link>
    <description>Global automated sports news network with live coverage, instant analysis, and multi-sport feeds.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${siteUrl}/api/rss" rel="self" type="application/rss+xml" />
    ${itemsXml}
  </channel>
</rss>`;

      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      res.send(rssXml);
    } catch (err) {
      res.status(500).send("Failed to generate RSS feed");
    }
  });

  // SEO: XML Sitemap
  app.get("/api/sitemap.xml", (_req, res) => {
    try {
      const articles = db.getArticles();
      const siteUrl = process.env.APP_URL || "https://sportspulse.network";

      const articleUrls = articles
        .map(
          (a) => `
  <url>
    <loc>${siteUrl}/#article/${a.slug}</loc>
    <lastmod>${new Date(a.updatedAt || a.publishedAt).toISOString().split("T")[0]}</lastmod>
    <changefreq>daily</changefreq>
    <priority>${a.isBreaking ? "0.9" : "0.7"}</priority>
  </url>`
        )
        .join("");

      const categories: SportCategory[] = [
        "Cricket",
        "Football",
        "American Football",
        "Tennis",
        "Baseball",
        "Athletics",
        "Basketball",
        "Motorsport",
        "Other Sports",
      ];

      const categoryUrls = categories
        .map(
          (c) => `
  <url>
    <loc>${siteUrl}/#category/${encodeURIComponent(c)}</loc>
    <changefreq>hourly</changefreq>
    <priority>0.8</priority>
  </url>`
        )
        .join("");

      const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl}/</loc>
    <changefreq>always</changefreq>
    <priority>1.0</priority>
  </url>
  ${categoryUrls}
  ${articleUrls}
</urlset>`;

      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      res.send(sitemap);
    } catch (err) {
      res.status(500).send("Failed to generate sitemap");
    }
  });

  // Start the automated 15-minute ingestion engine
  newsIngestionEngine.startScheduler();

  // Vite middleware for development vs static build in production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });

    // Dynamic Open Graph handler for /article/:slug (Social Crawlers & Direct Visitors)
    app.get("/article/:slug", async (req, res, next) => {
      try {
        const { slug } = req.params;
        const article = db.getArticleBySlug(slug);
        if (!article) return next();

        const host = req.headers.host || "sportspulse.network";
        const protocol = req.protocol === "https" || req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
        const isPublicHttps = protocol === "https" && !host.includes("localhost") && !host.includes("127.0.0.1");
        const canonicalBase = isPublicHttps ? `${protocol}://${host}` : (process.env.APP_URL || "https://sportspulse.network");
        const canonicalUrl = `${canonicalBase}/article/${article.slug}`;

        const templatePath = path.resolve(process.cwd(), "index.html");
        let template = fs.readFileSync(templatePath, "utf-8");
        template = injectOpenGraphTags(template, article, canonicalUrl);
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);

        res.setHeader("Content-Type", "text/html; charset=utf-8").send(transformed);
      } catch (e) {
        next(e);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));

    app.get("/article/:slug", (req, res) => {
      try {
        const { slug } = req.params;
        const article = db.getArticleBySlug(slug);
        const indexPath = path.join(distPath, "index.html");

        if (!article || !fs.existsSync(indexPath)) {
          return res.sendFile(indexPath);
        }

        const host = req.headers.host || "sportspulse.network";
        const protocol = req.protocol === "https" || req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
        const isPublicHttps = protocol === "https" && !host.includes("localhost") && !host.includes("127.0.0.1");
        const canonicalBase = isPublicHttps ? `${protocol}://${host}` : (process.env.APP_URL || "https://sportspulse.network");
        const canonicalUrl = `${canonicalBase}/article/${article.slug}`;

        let template = fs.readFileSync(indexPath, "utf-8");
        template = injectOpenGraphTags(template, article, canonicalUrl);

        res.setHeader("Content-Type", "text/html; charset=utf-8").send(template);
      } catch (e) {
        res.sendFile(path.join(distPath, "index.html"));
      }
    });

    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[SportPulse Server] Running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
