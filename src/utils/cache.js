import { redis } from "../config/redis.js";

const PREFIX = "ecom:";
const DEFAULT_TTL_SECONDS = 60;

export const cacheKeys = {
    activeProducts: "products:active",
    product: (id) => `product:${id}`,
};

// All helpers are no-ops when Redis is unavailable, so callers can
// always fall back to the database.

export const cacheGet = async (key) => {
    if (!redis?.isReady) return null;

    try {
        const value = await redis.get(PREFIX + key);
        return value ? JSON.parse(value) : null;
    } catch (error) {
        console.error(`Cache get failed for ${key}:`, error.message);
        return null;
    }
};

export const cacheSet = async (key, value, ttlSeconds = DEFAULT_TTL_SECONDS) => {
    if (!redis?.isReady) return;

    try {
        await redis.set(PREFIX + key, JSON.stringify(value), { EX: ttlSeconds });
    } catch (error) {
        console.error(`Cache set failed for ${key}:`, error.message);
    }
};

export const cacheDel = async (...keys) => {
    if (!redis?.isReady || keys.length === 0) return;

    try {
        await redis.del(keys.map((key) => PREFIX + key));
    } catch (error) {
        console.error(`Cache delete failed for ${keys.join(", ")}:`, error.message);
    }
};
