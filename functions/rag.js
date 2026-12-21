const STOP_WORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "in", "on", "at", "to",
  "for", "of", "and", "or", "my", "me", "i", "you", "your", "can", "could",
  "please", "what", "which", "who", "how", "do", "does", "show", "give",
  "tell", "about", "any", "with", "from", "have", "has", "want", "need",
  "quickkart", "best", "good",
]);

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

function parseQueryHints(query) {
  const q = String(query || "").toLowerCase();
  const priceMatch = q.match(/(?:under|below|less than|within|max)\s*(?:rs\.?|inr|₹)?\s*(\d+)/);
  const maxPrice = priceMatch ? Number(priceMatch[1]) : null;
  const wantsVeg = /\bveg\b|\bvegetarian\b/.test(q) && !/\bnon[\s-]?veg\b/.test(q);
  const wantsNonVeg = /\bnon[\s-]?veg\b|\bchicken\b|\bmutton\b|\bfish\b/.test(q);
  const wantsOrder = /\border\b|\btrack\b|\bstatus\b|\blatest\b|\bplaced\b/.test(q);
  const wantsFood = /\bfood\b|\bdish\b|\bmeal\b|\bbiryani\b|\bdining\b|\bveg\b/.test(q);
  const wantsProduct = /\bproduct\b|\btech\b|\bphone\b|\bwatch\b|\bheadphone\b|\bshop\b/.test(q);
  return { maxPrice, wantsVeg, wantsNonVeg, wantsOrder, wantsFood, wantsProduct };
}

function buildChunks({ items = [], kbDocs = [], orders = [] }) {
  const chunks = [];

  for (const item of items) {
    const typeLabel = item.type === "food" ? "Food Dish" : "Shopping Product";
    const diet = item.type === "food" ? (item.veg ? "Vegetarian" : "Non-Vegetarian") : "";
    const parts = [
      `${typeLabel}: ${item.name}`,
      item.category ? `Category: ${item.category}` : "",
      item.cuisine ? `Cuisine: ${item.cuisine}` : "",
      diet ? `Diet: ${diet}` : "",
      item.price ? `Price: ₹${item.price}` : "",
      item.rating ? `Rating: ${item.rating}/5` : "",
      item.deliveryTime ? `Delivery: ${item.deliveryTime}` : "",
      item.description ? item.description : "",
    ].filter(Boolean);

    chunks.push({
      id: `item-${item.id || item.name}`,
      source: item.type === "food" ? "Food Menu" : "Product Catalog",
      title: item.name,
      text: parts.join(". "),
      meta: {
        kind: "item",
        type: item.type || "product",
        price: Number(item.price) || 0,
        veg: item.veg === true,
      },
    });
  }

  for (const doc of kbDocs) {
    chunks.push({
      id: `kb-${doc.id || doc.title}`,
      source: `Policy • ${doc.category || "Store"}`,
      title: doc.title,
      text: `${doc.title}. ${doc.content}`,
      meta: { kind: "kb" },
    });
  }

  for (const order of orders) {
    const shortId = String(order.id || "").slice(0, 8).toUpperCase();
    const summary = (order.items || [])
      .map((i) => `${i.name} x${i.qty}`)
      .join(", ");
    chunks.push({
      id: `order-${order.id}`,
      source: `Order #${shortId}`,
      title: `Order #${shortId} (${order.status || "Placed"})`,
      text: `Order #${shortId}. Status: ${order.status || "Placed"}. Total: ₹${order.total}. Payment: ${order.paymentMethod}. Items: ${summary}. Address: ${order.address}.`,
      meta: {
        kind: "order",
        createdSec: order.createdAt?.seconds || 0,
      },
    });
  }

  return chunks;
}

function retrieveTopChunks(query, chunks, topK = 5) {
  if (!chunks.length) return [];
  const queryTokens = tokenize(query);
  const hints = parseQueryHints(query);

  // Build IDF map across chunks
  const docFreq = new Map();
  const tokenizedDocs = chunks.map((chunk) => {
    const tokens = tokenize(`${chunk.title} ${chunk.text}`);
    const unique = new Set(tokens);
    for (const t of unique) {
      docFreq.set(t, (docFreq.get(t) || 0) + 1);
    }
    return { chunk, tokens, titleTokens: new Set(tokenize(chunk.title)) };
  });

  const totalDocs = chunks.length;

  const scored = tokenizedDocs.map(({ chunk, tokens, titleTokens }) => {
    const counts = new Map();
    for (const t of tokens) {
      counts.set(t, (counts.get(t) || 0) + 1);
    }

    let score = 0;
    for (const qt of queryTokens) {
      const tf = counts.get(qt) || 0;
      if (tf > 0) {
        const df = docFreq.get(qt) || 1;
        const idf = Math.log(1 + totalDocs / df);
        score += (1 + Math.log(tf)) * idf;
        if (titleTokens.has(qt)) score += 1.6 * idf;
      }
    }

    // Apply intent & filter boosts
    if (hints.wantsOrder && chunk.meta.kind === "order") {
      score += 4.5 + (chunk.meta.createdSec > 0 ? 0.5 : 0);
    }
    if (hints.wantsFood && chunk.meta.type === "food") {
      score += 1.5;
    }
    if (hints.wantsProduct && chunk.meta.type === "product") {
      score += 1.5;
    }
    if (chunk.meta.kind === "item" && hints.maxPrice !== null) {
      if (chunk.meta.price > 0 && chunk.meta.price <= hints.maxPrice) {
        score += 3.0;
      } else {
        score -= 2.5;
      }
    }
    if (chunk.meta.type === "food") {
      if (hints.wantsVeg && chunk.meta.veg) score += 2.2;
      if (hints.wantsVeg && !chunk.meta.veg) score -= 2.0;
      if (hints.wantsNonVeg && !chunk.meta.veg) score += 2.2;
    }

    return { chunk, score };
  });

  // Always include latest order when user asks about order status
  const positive = scored
    .filter((s) => s.score > 0.25)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (b.chunk.meta.createdSec || 0) - (a.chunk.meta.createdSec || 0);
    })
    .slice(0, topK)
    .map((s) => s.chunk);

  if (positive.length > 0) return positive;

  if (hints.wantsOrder) {
    return chunks
      .filter((c) => c.meta.kind === "order")
      .sort((a, b) => (b.meta.createdSec || 0) - (a.meta.createdSec || 0))
      .slice(0, 2);
  }

  return chunks.filter((c) => c.meta.kind === "kb").slice(0, 3);
}

function buildRagPrompt(query, retrieved) {
  const contextText = retrieved
    .map((c, idx) => `[${idx + 1}] (${c.source}) ${c.text}`)
    .join("\n");

  return [
    "You are QuickKart Assistant, a helpful customer support and shopping assistant for QuickKart (food delivery + curated shopping app in Erode, Tamil Nadu).",
    "Answer the user's question strictly using the retrieved context below.",
    "Do NOT invent prices, discount codes, or order statuses that are not in the context.",
    "Keep replies concise, clear, and friendly (under 110 words). Use ₹ for prices.",
    "",
    "Retrieved Context:",
    contextText || "(No matching context found.)",
    "",
    `User Question: ${query}`,
  ].join("\n");
}

function generateGroundedFallback(query, retrieved) {
  if (!retrieved.length) {
    return "I couldn't find matching items, orders, or policies in QuickKart right now. Try asking about veg food under ₹300, delivery fees, payment methods, or your latest order.";
  }

  const topLines = retrieved.slice(0, 4).map((c) => `• ${c.title}: ${c.text.replace(`${c.title}. `, "")}`);
  return `Based on QuickKart's live records:\n${topLines.join("\n")}`;
}

module.exports = {
  tokenize,
  buildChunks,
  retrieveTopChunks,
  buildRagPrompt,
  generateGroundedFallback,
};