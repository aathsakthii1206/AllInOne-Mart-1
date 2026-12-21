const stopWords = new Set([
  "a", "an", "and", "are", "can", "do", "for", "from", "i", "in", "is",
  "it", "me", "of", "on", "or", "please", "show", "the", "to", "what",
  "which", "with", "you",
]);

/**
 * Convert text into lowercase terms for catalog retrieval.
 * @param {string} value Text to tokenize.
 * @return {!Set<string>} Unique query terms.
 */
function tokenize(value) {
  const tokens = String(value || "")
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) || [];
  return new Set(
      tokens.filter((token) => token.length > 1 && !stopWords.has(token)),
  );
}

/**
 * Build the searchable text fields for a catalog item.
 * @param {!Object} item Catalog record.
 * @return {string} Searchable catalog text.
 */
function itemText(item) {
  return [
    item.name,
    item.type,
    item.category,
    item.cuisine,
    item.description,
    item.veg === true ? "vegetarian veg vegan" : "",
    item.veg === false ? "non vegetarian non-veg" : "",
  ].filter(Boolean).join(" ");
}

/**
 * Return the most relevant catalog items for a user query.
 * @param {!Array<!Object>} items Catalog records.
 * @param {string} searchText User question and relevant conversation.
 * @return {!Array<!Object>} The best matching records.
 */
function retrieveItems(items, searchText) {
  const queryTerms = tokenize(searchText);
  const budgetPattern =
    "(?:under|below|less than|up to|upto|maximum|max|within)" +
    "\\s*(?:₹|rs\\.?\\s*)?([\\d,]+)";
  const budgetMatch = searchText.match(new RegExp(budgetPattern, "i"));
  const maximumPrice = budgetMatch ?
    Number(budgetMatch[1].replace(/,/g, "")) :
    null;
  const wantsNonVeg = /\bnon[\s-]?veg(?:etarian)?\b/i.test(searchText);
  const wantsVeg = !wantsNonVeg &&
    /\b(?:veg|vegetarian|vegan)\b/i.test(searchText);
  if (
    queryTerms.size === 0 &&
    maximumPrice === null &&
    !wantsVeg &&
    !wantsNonVeg
  ) {
    return [];
  }

  return items
      .map((item) => {
        const allTerms = tokenize(itemText(item));
        const nameTerms = tokenize(item.name);
        let score = 0;
        queryTerms.forEach((term) => {
          if (allTerms.has(term)) score += 1;
          if (nameTerms.has(term)) score += 3;
        });
        return {item, score};
      })
      .filter((result) => {
        if (
          wantsVeg &&
          (result.item.type !== "food" || result.item.veg !== true)
        ) {
          return false;
        }
        if (
          wantsNonVeg &&
          (result.item.type !== "food" || result.item.veg !== false)
        ) {
          return false;
        }
        if (maximumPrice !== null) {
          return Number.isFinite(Number(result.item.price)) &&
            Number(result.item.price) <= maximumPrice;
        }
        return result.score > 0;
      })
      .sort((left, right) => {
        if (maximumPrice !== null) {
          return Number(left.item.price) - Number(right.item.price);
        }
        return right.score - left.score;
      })
      .slice(0, 5)
      .map((result) => result.item);
}

module.exports = {retrieveItems};
