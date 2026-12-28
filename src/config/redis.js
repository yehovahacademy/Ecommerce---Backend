import { createClient } from "redis";

// 1. Create the client (it doesn't connect yet)
export const redis = createClient({
    url: process.env.REDIS_URL,

    socket: {
        reconnectStrategy: (retries) => Math.min(retries * 500, 5000),
    },
});

// 2. Without this listener, a Redis error would crash the whole server
redis.on("error", (error) => {
    console.error("Redis error:", error.message);
});

// 3. A function we call once when the server starts
export const connectRedis = async () => {
    try {
        await redis.connect();
        console.log("Redis connected successfully");
    } catch (error) {
        console.error("Redis connection failed:", error.message);
    }
};


export const clearProductCache = async() => {
    if(!redis.isReady) return;

    try{
        await redis.del("products:all");
        console.log("Product cache cleared");
    } catch(error){
        console.error("Failed to clear product cache:", error.message)
    }
}