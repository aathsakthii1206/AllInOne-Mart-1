const { onCall, HttpsError } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const {
  buildChunks,
  retrieveTopChunks,
  buildRagPrompt,
  generateGroundedFallback,
} = require("./rag");

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

async function callGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!apiKey || !model) return null;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const resp = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 320,
      },
    }),
  });

  if (!resp.ok) {
    throw new Error(`Gemini API HTTP ${resp.status}`);
  }

  const data = await resp.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
}

exports.quickkartChat = onCall({ region: "us-central1", cors: true }, async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Please sign in to chat with QuickKart Assistant.");
  }

  const rawQuestion = String(request.data?.question || "").trim();
  if (!rawQuestion) {
    throw new HttpsError("invalid-argument", "Question cannot be empty.");
  }
  const question = rawQuestion.slice(0, 500);
  const uid = request.auth.uid;

  const [itemSnap, kbSnap, orderSnap] = await Promise.all([
    db.collection("items").get(),
    db.collection("knowledge_base").get(),
    db.collection("orders").where("userId", "==", uid).get(),
  ]);

  const items = itemSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const kbDocs = kbSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const orders = orderSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));

  const chunks = buildChunks({ items, kbDocs, orders });
  const retrieved = retrieveTopChunks(question, chunks, 5);

  let reply = null;
  let mode = "local-rag";

  try {
    const prompt = buildRagPrompt(question, retrieved);
    const llmText = await callGemini(prompt);
    if (llmText) {
      reply = llmText;
      mode = "gemini-rag";
    }
  } catch (err) {
    console.error("Gemini call failed, using grounded fallback:", err.message);
  }

  if (!reply) {
    reply = generateGroundedFallback(question, retrieved);
  }

  return {
    reply,
    mode,
    sources: retrieved.map((c) => ({
      id: c.id,
      source: c.source,
      title: c.title,
    })),
  };
});