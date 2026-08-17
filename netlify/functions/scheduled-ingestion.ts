import { schedule } from "@netlify/functions";
import { runNewsSyncNow } from "../../server/ingestion.js";

const scheduledHandler = async (event: any) => {
  const timestamp = new Date().toISOString();
  console.log(`[Netlify Scheduled Function] Running 15-minute sports news ingestion cycle at ${timestamp}`);
  
  try {
    const log = await runNewsSyncNow("scheduled");
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        success: true,
        message: "Netlify scheduled sports news ingestion completed successfully",
        timestamp,
        log,
      }),
    };
  } catch (error) {
    console.error("[Netlify Scheduled Function Error]:", error);
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        success: false,
        error: "Netlify scheduled ingestion failed",
        details: (error as Error).message,
      }),
    };
  }
};

// Configure Netlify 15-minute cron schedule (standard 5-part cron syntax)
export const handler = schedule("*/15 * * * *", scheduledHandler);
