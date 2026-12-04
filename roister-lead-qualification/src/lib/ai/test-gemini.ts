
import "dotenv/config";
import { gemini, GEMINI_MODEL } from "./gemini";

async function main() {
  try {
    const response = await gemini.models.generateContent({
      model: GEMINI_MODEL,
      contents: "Reply with exactly: Gemini connection successful",
    });

    console.log("Model:", GEMINI_MODEL);
    console.log("Response:", response.text);
  } catch (error) {
    console.error("Gemini connection failed:", error);
    process.exitCode = 1;
  }
}

main();
