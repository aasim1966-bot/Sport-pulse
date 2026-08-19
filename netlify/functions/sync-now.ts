import { runNewsSyncNow } from "../../server/ingestion.js";
import { db } from "../../server/db.js";

export const handler = async (event: any) => {
  const timestamp = new Date().toISOString();
  console.log(`[Netlify Function] On-demand Run News Sync Now invoked at ${timestamp}`);
  
  try {
    const log = await runNewsSyncNow("manual");
    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
      body: JSON.stringify({
        success: true,
        message: "Sports Pulse news sync completed successfully",
        timestamp,
        cloudProvider: db.getCloudProvider(),
        diagnostics: {
          sourcesChecked: log.sourcesChecked,
          storiesFound: log.storiesFound,
          storiesPublished: log.storiesPublished,
          storiesRejected: log.storiesRejected,
          storiesRejectedOld: log.storiesRejectedOld,
          storiesRejectedDuplicate: log.storiesRejectedDuplicate,
          storiesInvalidDate: log.storiesInvalidDate,
          errors: log.errors,
          durationMs: log.durationMs,
          status: log.status,
        },
        log,
      }),
    };
  } catch (error) {
    console.error("[Netlify Function sync-now Error]:", error);
    return {
      statusCode: 500,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
      body: JSON.stringify({
        success: false,
        error: "News sync failed",
        details: (error as Error).message,
      }),
    };
  }
};

