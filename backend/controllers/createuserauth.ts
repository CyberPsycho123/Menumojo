import express from "express";
import { users } from "../models/userauth.ts";
import jwt from 'jsonwebtoken';
import argon2 from "argon2";

async function sendUserAuth(
    req: express.Request,
    res: express.Response,
): Promise<void> {
    try {
        const { username, email, phonenumber, address, pincode, state, district, password } = req.body;
        if (typeof password !== "string" || password.length < 8 || password.length > 128) {
            res.status(400).json({ success: false, message: "Password must be between 8 and 128 characters." });
            return;
        }

        const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
        await users.create({
            username,
            email,
            phonenumber,
            address,
            pincode,
            state,
            district,
            passwordHash
        });
        const normalizedEmail = email.trim().toLowerCase();
        const token = jwt.sign({ email: normalizedEmail }, process.env.JWT_SECRET as string, { expiresIn: "1h" });
        res.cookie("authToken", token, { httpOnly: true, secure: true, sameSite: "none" });
        res.status(201).json({ success: true, message: "User created successfully" });
    }
    catch (error: unknown) {
        const mongoError = error as { code?: number };
        if (mongoError.code === 11000) {
            res.status(409).json({ success: false, message: "An account already exists with those details." });
            return;
        }
        res.status(500).json({ success: false, message: "Error creating user"});
        
    }
}

export default sendUserAuth;
