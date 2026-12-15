import express from "express";  
import jwt from 'jsonwebtoken';
import { users } from "../models/userauth.ts";



async function getUserAuth(
    req: express.Request,
    res: express.Response,
): Promise<void> {
    try {
        const authToken = req.cookies.authToken;
        if (!authToken) {
            res.status(401).json({ success: false, message: "No authentication token provided" });
            return;
        }

        // Verify the token
        const decoded = jwt.verify(authToken, process.env.JWT_SECRET as string);
        if (typeof decoded === "string" || typeof decoded.email !== "string") {
            res.status(401).json({ success: false, message: "Invalid authentication token" });
            return;
        }
        const user = await users.findOne({ email: decoded.email }).select("username email");
        if (!user) {
            res.status(401).json({ success: false, message: "User account not found" });
            return;
        }
        res.json({ success: true, message: "User authenticated", user: { username: user.username, email: user.email } });
    } catch (error: unknown) {
        res.status(401).json({ success: false, message: "Invalid or expired token"});
    }
}

export default getUserAuth;           
