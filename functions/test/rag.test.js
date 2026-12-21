const assert = require("node:assert/strict");
const test = require("node:test");
const {retrieveItems} = require("../rag");

const catalog = [
  {
    id: "headphones",
    name: "AeroSound Pro Wireless Headphones",
    type: "product",
    category: "Electronics",
    description: "Active noise cancellation and deep bass.",
    price: 2399,
  },
  {
    id: "biryani",
    name: "Biryani Darbar",
    type: "food",
    cuisine: "North Indian, Biryani",
    price: 350,
    veg: false,
  },
  {
    id: "pizza",
    name: "Pizza Craft",
    type: "food",
    cuisine: "Italian, Woodfired",
    price: 400,
    veg: true,
  },
  {
    id: "dosa",
    name: "Kongu Dosa House",
    type: "food",
    cuisine: "South Indian, Breakfast",
    price: 180,
    veg: true,
  },
];

test("retrieves catalog items using descriptive terms", () => {
  const matches = retrieveItems(catalog, "headphones with noise cancellation");
  assert.deepEqual(matches.map((item) => item.id), ["headphones"]);
});

test("filters to vegetarian food for veg questions", () => {
  const matches = retrieveItems(catalog, "show me veg food options");
  assert.deepEqual(matches.map((item) => item.id), ["pizza", "dosa"]);
});

test("returns only items within a requested price cap, cheapest first", () => {
  const matches = retrieveItems(catalog, "what can I get under ₹400");
  assert.deepEqual(
      matches.map((item) => item.id),
      ["dosa", "biryani", "pizza"],
  );
});

test("returns no records when the catalog has no relevant match", () => {
  assert.deepEqual(
      retrieveItems(catalog, "garden furniture"),
      [],
  );
});
