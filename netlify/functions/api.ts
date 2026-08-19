import { db } from "../../server/db.js";
import { runNewsSyncNow, newsIngestionEngine } from "../../server/ingestion.js";
import type { SportCategory } from "../../src/types.js";

interface NetlifyEvent {
  path: string;
  httpMethod: string;
  queryStringParameters?: Record<string, string>;
  body?: string | null;
  headers: Record<string, string>;
}

export const handler = async (event: NetlifyEvent) => {
  // Extract path relative to /api or /.netlify/functions/api
  let reqPath = event.path || "";
  reqPath = reqPath.replace(/^\/\.netlify\/functions\/api/, "");
  reqPath = reqPath.replace(/^\/api/, "");
  if (!reqPath || reqPath === "") reqPath = "/";

  const method = (event.httpMethod || "GET").toUpperCase();
  const query = event.queryStringParameters || {};
  
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  };

  if (method === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }

  // Ensure latest items from persistent cloud DB are synced
  await db.syncFromCloud().catch(() => {});

  try {
    // 1. Health
    if (reqPath === "/health" || reqPath === "/") {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          status: "ok",
          name: "Sports Pulse Netlify API",
          cloudProvider: db.getCloudProvider(),
          time: new Date().toISOString(),
        }),
      };
    }

    // 2. News listing /api/news
    if (reqPath === "/news" && method === "GET") {
      const category = query.category as SportCategory | "All" | undefined;
      const search = query.search;
      const tag = query.tag;
      const isBreaking = query.isBreaking === "true" ? true : query.isBreaking === "false" ? false : undefined;
      const status = query.status as "published" | "pending" | "rejected" | undefined;
      const limit = query.limit ? parseInt(query.limit, 10) : undefined;

      const articles = db.getArticles({
        category,
        search,
        tag,
        isBreaking,
        status,
        limit,
      });

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          total: articles.length,
          articles,
          cloudProvider: db.getCloudProvider(),
        }),
      };
    }

    // 3. News by slug or sub-routes /api/news/:slug
    if (reqPath.startsWith("/news/")) {
      const parts = reqPath.split("/").filter(Boolean); // ['news', 'slug-or-id', 'like'...]
      const slugOrId = parts[1];
      const action = parts[2];

      if (action === "like" && method === "POST") {
        const likes = db.incrementLikes(slugOrId);
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({ success: true, likes }),
        };
      }

      if (action === "view" && method === "POST") {
        db.incrementViews(slugOrId);
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({ success: true }),
        };
      }

      if (method === "GET") {
        const article = db.getArticleBySlug(slugOrId);
        if (!article) {
          return {
            statusCode: 404,
            headers,
            body: JSON.stringify({ error: "Article not found" }),
          };
        }
        db.incrementViews(article.id);
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify(article),
        };
      }
    }

    // 4. Live scores /api/scores
    if (reqPath === "/scores" && method === "GET") {
      const matches = db.getLiveMatches();
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          total: matches.length,
          matches,
        }),
      };
    }

    // 5. Standings /api/standings
    if (reqPath === "/standings" && method === "GET") {
      const standings = db.getStandings();
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ standings }),
      };
    }

    // 6. Trending topics /api/trending
    if (reqPath === "/trending" && method === "GET") {
      const articles = db.getArticles({ limit: 40 });
      const tagMap = new Map<string, number>();
      for (const a of articles) {
        for (const t of a.tags) {
          tagMap.set(t, (tagMap.get(t) || 0) + 1);
        }
      }
      const trending = Array.from(tagMap.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ trending }),
      };
    }

    // 7. Automation status /api/automation/status
    if (reqPath === "/automation/status" && method === "GET") {
      const status = newsIngestionEngine.getStatus();
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify(status),
      };
    }

    // 8. Automation trigger /api/automation/run or /api/automation/sync
    if ((reqPath === "/automation/run" || reqPath === "/automation/sync") && method === "POST") {
      const log = await runNewsSyncNow("manual");
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          message: "Manual sports news ingestion cycle triggered",
          log,
        }),
      };
    }

    // 9. Automation logs /api/automation/logs
    if (reqPath === "/automation/logs" && method === "GET") {
      const limit = query.limit ? parseInt(query.limit, 10) : 20;
      const logs = db.getAutomationLogs(limit);
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ logs }),
      };
    }

    // 10. Feed sources /api/sources
    if (reqPath === "/sources" && method === "GET") {
      const sources = db.getFeedSources();
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ sources }),
      };
    }

    if (reqPath.startsWith("/sources/") && (method === "PATCH" || method === "PUT")) {
      const sourceId = reqPath.split("/")[2];
      const body = event.body ? JSON.parse(event.body) : {};
      db.updateFeedSource(sourceId, body);
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true }),
      };
    }

    return {
      statusCode: 404,
      headers,
      body: JSON.stringify({ error: `Not found: ${method} ${reqPath}` }),
    };
  } catch (err) {
    console.error("[Netlify API Error]:", err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: "Internal Server Error",
        message: (err as Error).message,
      }),
    };
  }
};
