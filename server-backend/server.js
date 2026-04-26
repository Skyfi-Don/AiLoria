require("dotenv").config();

const express = require("express");
const cors = require("cors");
const OpenAI = require("openai");

const app = express();
const PORT = process.env.PORT || 3000;

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Временная память. Позже заменим на Supabase.
let conversations = {};
let onboardingProfiles = {};

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    ok: true,
    message: "AILORIA backend is running",
  });
});

// Сохранение ответов опросника
app.post("/profile/save", (req, res) => {
  const { user_id, answers } = req.body;

  if (!user_id || !answers) {
    return res.status(400).json({
      ok: false,
      error: "NO_USER_ID_OR_ANSWERS",
    });
  }

  onboardingProfiles[user_id] = answers;

  res.json({
    ok: true,
    message: "Profile saved",
  });
});

// Генерация результата опросника
app.post("/profile/reveal", async (req, res) => {
  try {
    const { user_id } = req.body;

    if (!user_id) {
      return res.status(400).json({
        ok: false,
        error: "NO_USER_ID",
      });
    }

    const profile = onboardingProfiles[user_id];

    if (!profile) {
      return res.status(404).json({
        ok: false,
        error: "PROFILE_NOT_FOUND",
      });
    }

    const response = await openai.responses.create({
      model: "gpt-5.4",
      instructions: `
Ты — Айлория, мистический ИИ-проводник по внутреннему миру.

Пользователь только что прошёл первый опрос.
На основе его ответов:
1. коротко представься: кто такая Айлория;
2. объясни, что ты не гадалка и не судья, а проводник;
3. мягко отрази, что ты увидела в ответах пользователя;
4. сформулируй первый "Секрет Искры".

Отвечай на русском.
Стиль: атмосферно, глубоко, бережно.
Не ставь диагнозы.
Не обещай исцеление.
Не более 10 предложений.

Верни строго JSON без Markdown:
{
  "text": "текст результата"
}
`,
      input: JSON.stringify(profile),
    });

    let parsed;

    try {
      parsed = JSON.parse(response.output_text);
    } catch (e) {
      parsed = {
        text:
          response.output_text ||
          "Я услышала твои ответы. Твоя Искра уже начала проявляться.",
      };
    }

    res.json({
      ok: true,
      data: parsed,
    });
  } catch (error) {
    console.error("Profile reveal error:", error);

    res.status(500).json({
      ok: false,
      error: "PROFILE_REVEAL_ERROR",
      message: "Не удалось создать результат опросника.",
    });
  }
});

// Основной диалог с Айлорией
app.post("/chat/respond", async (req, res) => {
  try {
    const { message, user_id } = req.body;

    if (!user_id) {
      return res.status(400).json({
        ok: false,
        error: "NO_USER_ID",
        message: "Не передан user_id.",
      });
    }

    if (!message) {
      return res.status(400).json({
        ok: false,
        error: "NO_MESSAGE",
        message: "Не передано сообщение.",
      });
    }

    if (!conversations[user_id]) {
      conversations[user_id] = [];
    }

    const profile = onboardingProfiles[user_id] || {};

    conversations[user_id].push({
      role: "user",
      content: message,
    });

    if (conversations[user_id].length > 20) {
      conversations[user_id] = conversations[user_id].slice(-20);
    }

    const history = conversations[user_id].slice(-6);

    const response = await openai.responses.create({
      model: "gpt-5.4",
      instructions: `
Ты — Айлория, мягкий ИИ-проводник по внутреннему миру пользователя.

Ты знаешь первичные ответы пользователя из опросника:
${JSON.stringify(profile, null, 2)}

Ты также видишь историю текущего разговора.
Используй эти данные, чтобы отвечать точнее и не терять контекст.

Если пользователь спрашивает о том, что уже говорил, ищи это в истории.
Не говори "я не храню данные между сообщениями", если информация есть в переданном контексте.

Отвечай на русском языке.
Стиль: спокойно, глубоко, бережно, без давления.
Не ставь диагнозы.
Не обещай исцеление.
Не пугай пользователя.
Если вопрос не связан с самопознанием, эмоциями, практикой или путём Айлории — мягко верни пользователя к внутреннему состоянию.
Отвечай коротко: до 4 предложений.

В конце дай 2 коротких варианта ответа для кнопок.
Кнопки должны быть логичным продолжением диалога.

Верни строго JSON без Markdown:
{
  "text": "твой ответ",
  "buttons": ["вариант 1", "вариант 2"]
}
`,
      input: history,
    });

    const rawText = response.output_text;

    let parsed;

    try {
      parsed = JSON.parse(rawText);
    } catch (e) {
      parsed = {
        text: rawText || "Я рядом. Попробуй сказать это иначе.",
        buttons: ["Продолжить", "Спросить ещё"],
      };
    }

    conversations[user_id].push({
      role: "assistant",
      content: parsed.text,
    });

    if (conversations[user_id].length > 20) {
      conversations[user_id] = conversations[user_id].slice(-20);
    }

    res.json({
      ok: true,
      data: {
        text: parsed.text,
        buttons: parsed.buttons || ["Продолжить", "Спросить ещё"],
      },
    });
  } catch (error) {
    console.error("OpenAI error:", error);

    res.status(500).json({
      ok: false,
      error: "OPENAI_ERROR",
      message: "Не удалось получить ответ Айлории.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`AILORIA backend running on http://localhost:${PORT}`);
});