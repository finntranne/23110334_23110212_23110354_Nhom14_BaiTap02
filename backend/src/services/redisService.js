const redis = require("redis");

const redisUrl = process.env.REDIS_URL || "redis://127.0.0.1:6379";
const redisTTL = parseInt(process.env.REDIS_TTL, 10) || 1800; // Default 30 mins
const maxMemory = process.env.REDIS_MAXMEMORY || "100mb";
const maxMemoryPolicy = process.env.REDIS_MAXMEMORY_POLICY || "allkeys-lru";

let client = null;

const connectRedis = async () => {
  if (client) return client;

  client = redis.createClient({
    url: redisUrl,
    socket: {
      reconnectStrategy: (retries) => {
        // Hạn chế số lần thử lại tối đa hoặc thời gian giãn cách để tránh nghẽn log
        console.log(`[Redis] Đang thử kết nối lại... Lần ${retries}`);
        return Math.min(retries * 50, 2000);
      }
    }
  });

  client.on("error", (err) => {
    console.error("🔴 [Redis] Lỗi kết nối:", err.message);
  });

  client.on("connect", () => {
    console.log("🟢 [Redis] Đang thiết lập kết nối...");
  });

  client.on("ready", async () => {
    console.log("🟢 [Redis] Kết nối thành công và sẵn sàng!");
    // Cấu hình maxmemory & maxmemory-policy
    try {
      await client.configSet("maxmemory", maxMemory);
      console.log(`✓ [Redis] Thiết lập cấu hình maxmemory: ${maxMemory}`);
    } catch (err) {
      console.warn(`⚠️ [Redis] Không thể thiết lập CONFIG maxmemory (có thể do phân quyền server):`, err.message);
    }

    try {
      await client.configSet("maxmemory-policy", maxMemoryPolicy);
      console.log(`✓ [Redis] Thiết lập cấu hình maxmemory-policy: ${maxMemoryPolicy}`);
    } catch (err) {
      console.warn(`⚠️ [Redis] Không thể thiết lập CONFIG maxmemory-policy (có thể do phân quyền server):`, err.message);
    }
  });

  try {
    await client.connect();
  } catch (err) {
    console.error("🔴 [Redis] Không thể kết nối tới server Redis:", err.message);
  }

  return client;
};

const ensureRedisClient = async () => {
  if (!client || !client.isOpen) {
    const connectFn = module.exports.connectRedis || connectRedis;
    return connectFn();
  }

  return client;
};

// Key format: cart:userId
const getCartKey = (userId) => `cart:${userId}`;

/**
 * Cache-Aside: Đọc dữ liệu giỏ hàng từ Redis.
 * Tự động gia hạn TTL nếu tìm thấy dữ liệu.
 */
const getCart = async (userId) => {
  try {
    const activeClient = await ensureRedisClient();
    const key = getCartKey(userId);
    const data = await activeClient.get(key);
    if (data) {
      // Gia hạn TTL
      await client.expire(key, redisTTL);
      console.log(`[Redis Cache Hit] Giỏ hàng của user ${userId} được tải từ Redis.`);
      return JSON.parse(data);
    }
    console.log(`[Redis Cache Miss] Giỏ hàng của user ${userId} chưa có trong cache.`);
    return null;
  } catch (err) {
    console.error("Lỗi khi đọc giỏ hàng từ Redis:", err);
    return null;
  }
};

/**
 * Lưu giỏ hàng vào Redis với TTL.
 * Không cache giỏ hàng rỗng.
 */
const setCart = async (userId, cartId, items) => {
  try {
    const activeClient = await ensureRedisClient();
    const key = getCartKey(userId);
    if (!items || items.length === 0) {
      // Không cache giỏ hàng rỗng, xóa key nếu đã tồn tại
      await activeClient.del(key);
      console.log(`[Redis Cache] Giỏ hàng của user ${userId} rỗng, đã xóa khỏi cache.`);
      return;
    }

    // Chỉ lưu dữ liệu tối thiểu
    const minimalItems = items.map(item => ({
      courseId: item.courseId.toString(),
      addedAt: item.createdAt || item.addedAt || new Date().toISOString(),
      cartItemId: item._id ? item._id.toString() : (item.cartItemId ? item.cartItemId.toString() : undefined)
    }));

    const value = {
      cartId: cartId.toString(),
      items: minimalItems
    };

    await activeClient.set(key, JSON.stringify(value), {
      EX: redisTTL
    });
    console.log(`[Redis Cache Set] Lưu thành công giỏ hàng của user ${userId} vào Redis với TTL ${redisTTL}s.`);
  } catch (err) {
    console.error("Lỗi khi lưu giỏ hàng vào Redis:", err);
  }
};

/**
 * Xóa key cache
 */
const deleteCart = async (userId) => {
  try {
    const activeClient = await ensureRedisClient();
    const key = getCartKey(userId);
    await activeClient.del(key);
    console.log(`[Redis Cache Del] Xóa cache giỏ hàng của user ${userId}.`);
  } catch (err) {
    console.error("Lỗi khi xóa cache giỏ hàng khỏi Redis:", err);
  }
};

/**
 * Gia hạn TTL
 */
const renewCartTTL = async (userId) => {
  try {
    const activeClient = await ensureRedisClient();
    const key = getCartKey(userId);
    const exists = await activeClient.exists(key);
    if (exists) {
      await activeClient.expire(key, redisTTL);
      console.log(`[Redis Cache Extend] Gia hạn TTL cho giỏ hàng của user ${userId}.`);
    }
  } catch (err) {
    console.error("Lỗi khi gia hạn TTL giỏ hàng trên Redis:", err);
  }
};

/**
 * Read cached homepage data from Redis
 */
const getHomepageData = async () => {
  try {
    const activeClient = await ensureRedisClient();
    const data = await activeClient.get("homepage_data");
    if (data) {
      console.log("[Redis Cache Hit] Homepage data retrieved from Redis.");
      return JSON.parse(data);
    }
    console.log("[Redis Cache Miss] Homepage data not found in cache.");
    return null;
  } catch (err) {
    console.error("Lỗi khi đọc homepage data từ Redis:", err);
    return null;
  }
};

/**
 * Cache homepage data in Redis with a 5-minute TTL (300s)
 */
const setHomepageData = async (data) => {
  try {
    const activeClient = await ensureRedisClient();
    await activeClient.set("homepage_data", JSON.stringify(data), {
      EX: 300 // 5 minutes TTL
    });
    console.log("[Redis Cache Set] Homepage data cached in Redis (5 min TTL).");
  } catch (err) {
    console.error("Lỗi khi lưu homepage data vào Redis:", err);
  }
};

/**
 * Invalidate homepage data cache
 */
const deleteHomepageCache = async () => {
  try {
    const activeClient = await ensureRedisClient();
    await activeClient.del("homepage_data");
    console.log("[Redis Cache Del] Invalidated homepage data cache.");
  } catch (err) {
    console.error("Lỗi khi xóa homepage data cache khỏi Redis:", err);
  }
};

module.exports = {
  connectRedis,
  getCart,
  setCart,
  deleteCart,
  renewCartTTL,
  getHomepageData,
  setHomepageData,
  deleteHomepageCache,
  getClient: () => client
};
