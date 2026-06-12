import express from "express";
import multer from "multer";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";
import fs from "fs";

dotenv.config();

const app = express();
const upload = multer({ dest: "uploads/" });
app.use(express.static("public"));
app.use(cors());
app.use(express.json());

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.get("/", (req, res) => {
  res.send("Instagram GPT server is running");
});

app.post("/generate-instagram-caption", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "image is required" });
    }

    const imageBuffer = fs.readFileSync(req.file.path);
    const base64Image = imageBuffer.toString("base64");
    const mimeType = req.file.mimetype || "image/jpeg";

    const response = await client.responses.create({
      model: "gpt-5.5",
      instructions: `
あなたはInstagram投稿文を作る専門AIです。
画像を見て、Instagram向けの投稿文をJSONだけで返してください。
説明文やMarkdownは不要です。
      `,
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: `
この画像からInstagram投稿を作ってください。

返却形式:
{
  "title": "短いタイトル",
  "caption": "自然な本文",
  "hashtags": ["#タグ1", "#タグ2", "#タグ3"]
}
              `,
            },
            {
              type: "input_image",
              image_url: `data:${mimeType};base64,${base64Image}`,
            },
          ],
        },
      ],
    });

    fs.unlinkSync(req.file.path);

    const text = response.output_text;
    res.json(JSON.parse(text));
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "generation failed",
      detail: error.message,
    });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`server running on http://localhost:${port}`);
});
