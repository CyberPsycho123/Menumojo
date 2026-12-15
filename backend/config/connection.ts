import mongoose from "mongoose";
import express from "express";

async function startServer(app: express.Application, mongoUri: string): Promise<void> {
    try {
        const port = Number(process.env.PORT ?? 5000);

        if (!mongoUri) {
            throw new Error("Missing required environment variable: MONGO_URI");
        }

        if (!Number.isInteger(port) || port < 1 || port > 65535) {
            throw new Error("PORT must be an integer between 1 and 65535");
        }

        await mongoose.connect(mongoUri);
        console.info("Connected to MongoDB");

        const server = app.listen(port);
        await new Promise<void>((resolve, reject) => {
            server.once("listening", resolve);
            server.once("error", reject);
        });
        server.on("error", (error: Error) => {
            console.error("Backend server encountered an error:", error);
        });

        console.info(`Server is running on port ${port}`);
    }

    catch (error: unknown) {
        console.error("Failed to start backend server:", error);
        void mongoose.disconnect().catch((disconnectError: unknown) => {
            console.error("Failed to disconnect from MongoDB during shutdown:", disconnectError);
        });
    };
}



export default startServer;
