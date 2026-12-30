import { env } from "./config/env.config.js";
import { connectDB } from "./DB/db.connection.js";
import { connectRedis } from "./DB/redis.connection.js";
import app from "./app.js";

const startServer = async (): Promise<void> => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Connect to Redis
    await connectRedis();

    // Start Express Server
    app.listen(env.PORT, () => {
      console.log(`Server is running on port ${env.PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();


