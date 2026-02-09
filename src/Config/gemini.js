import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = "AIzaSyCeHDixqhJHfW8PqFInsfovtV090sUHk-Q"; // do not share

const genAI = new GoogleGenerativeAI(apiKey);



const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash", // ✅ supported
});


export default model;