import { Request, Response, NextFunction } from "express";
import User from "../models/user-model.js";
import { GoogleGenerativeAI } from "@google/generative-ai";

export const generateChatCompletion = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { message } = req.body;
    const user = await User.findById(res.locals.jwtData.id);
    if (!user)
      return res.status(401).json("User not registered / token malfunctioned");

    const chats = user.chats.map(({ role, content }) => ({
      role: role === "assistant" ? "model" : "user",
      parts: [{ text: content }],
    }));

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });

    const chat = model.startChat({ history: chats });
    const result = await chat.sendMessage(message);
    const response = await result.response;
    const text = response.text();

    user.chats.push({ content: message, role: "user" });
    user.chats.push({ content: text, role: "assistant" });
    await user.save();

    return res.status(200).json({ chats: user.chats });
  } catch (err) {
    console.log(err);
    return res.status(500).json({ message: "ERROR", cause: err.message });
  }
};

export const sendChatsToUser = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const user = await User.findById(res.locals.jwtData.id);
    if (!user)
      return res.status(401).json({ message: "ERROR", cause: "User not found" });
    if (user._id.toString() !== res.locals.jwtData.id)
      return res.status(401).json({ message: "ERROR", cause: "Permissions didn't match" });
    return res.status(200).json({ message: "OK", chats: user.chats });
  } catch (err) {
    console.log(err);
    return res.status(200).json({ message: "ERROR", cause: err.message });
  }
};

export const deleteAllChats = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const user = await User.findById(res.locals.jwtData.id);
    if (!user)
      return res.status(401).json({ message: "ERROR", cause: "User doesn't exist or token malfunctioned" });
    if (user._id.toString() !== res.locals.jwtData.id)
      return res.status(401).json({ message: "ERROR", cause: "Permissions didn't match" });
    //@ts-ignore
    user.chats = [];
    await user.save();
    return res.status(200).json({ message: "OK", chats: user.chats });
  } catch (err) {
    console.log(err);
    return res.status(200).json({ message: "ERROR", cause: err.message });
  }
};

export const getAllChats = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const user = await User.findById(res.locals.jwtData.id);
    if (!user)
      return res.status(401).json({ message: "ERROR", cause: "User not found" });
    if (user._id.toString() !== res.locals.jwtData.id)
      return res.status(401).json({ message: "ERROR", cause: "Permissions didn't match" });
    return res.status(200).json({ message: "OK", chats: user.chats });
  } catch (err) {
    console.log(err);
    return res.status(200).json({ message: "ERROR", cause: err.message });
  }
};