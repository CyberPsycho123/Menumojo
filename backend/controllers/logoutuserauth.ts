import express from "express";

async function logoutUserAuth(
    _req: express.Request,
    res: express.Response,
): Promise<void> {
    try {
        // Clear the authentication token cookie
        res.clearCookie("authToken", {
            httpOnly: true,
            secure: true,
            sameSite: "none",
        });
        res.status(200).json({ success: true, message: "User logged out successfully" });
    } catch {
        res.status(500).json({ success: false, message: "Error logging out user" });
    }
}

export default logoutUserAuth;
