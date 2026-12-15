import { createClient } from "redis";

// Redis is optional: without REDIS_URL the app runs with caching disabled.
const REDIS_URL = process.env.REDIS_URL;

export const redis = REDIS_URL
    ? createClient({
        url: REDIS_URL,
        // Fail fast instead of queueing commands while Redis is down,
        // so requests fall back to the database rather than hang.
        disableOfflineQueue: true,
        socket: {
            reconnectStrategy: (retries) => Math.min(retries * 500, 5000),
        },
    })
    : null;

if (redis) {
    // Log once per outage instead of on every reconnect attempt.
    let unavailable = false;

    redis.on("error", (error) => {
        if (unavailable) return;
        unavailable = true;
        console.error("Redis unavailable, serving without cache:", error.code || error.message);
    });

    redis.on("ready", () => {
        unavailable = false;
        console.log("Redis connected successfully");
    });
}

export const connectRedis = async () => {
    if (!redis) {
        console.log("REDIS_URL not set: caching disabled");
        return;
    }

    // Not awaited: the server starts even if Redis is down, and the client
    // keeps retrying in the background.
    redis.connect().catch((error) => {
        console.error("Redis connection failed, continuing without cache:", error.message);
    });
};

export const disconnectRedis = async () => {
    if (redis?.isOpen) {
        await redis.close();
    }
};
