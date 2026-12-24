/**
 * Mapped supermarket layouts.
 *
 * Coordinate system (metres):
 *   origin (0, 0) = store entrance
 *   +x = east / right along an aisle
 *   +y = north / forward down the main corridor
 *
 * Every node and edge below is a fixed, surveyed-style map coordinate and
 * walkable connection. Navigation distances are computed geometrically from
 * these coordinates -- never from random values.
 *
 * IMPORTANT: Product locations come from this stored inventory map only.
 * ShopSense does not read product labels and does not use OCR.
 */

export const DEFAULT_PRODUCTS = [
  // Aisle 1 - Dairy
  { name: 'Milk', aliases: ['whole milk', 'skim milk', 'dairy milk'], aisleNumber: 1, shelfNumber: 2, category: 'Dairy' },
  { name: 'Cheese', aliases: ['cheddar', 'cheese block'], aisleNumber: 1, shelfNumber: 1, category: 'Dairy' },
  { name: 'Yogurt', aliases: ['yoghurt', 'curd'], aisleNumber: 1, shelfNumber: 3, category: 'Dairy' },
  { name: 'Butter', aliases: ['table butter'], aisleNumber: 1, shelfNumber: 2, category: 'Dairy' },
  { name: 'Eggs', aliases: ['egg carton', 'brown eggs'], aisleNumber: 1, shelfNumber: 3, category: 'Dairy' },
  // Aisle 2 - Fruits
  { name: 'Apples', aliases: ['apple'], aisleNumber: 2, shelfNumber: 1, category: 'Fruits' },
  { name: 'Bananas', aliases: ['banana'], aisleNumber: 2, shelfNumber: 2, category: 'Fruits' },
  { name: 'Oranges', aliases: ['orange'], aisleNumber: 2, shelfNumber: 1, category: 'Fruits' },
  { name: 'Grapes', aliases: ['grape'], aisleNumber: 2, shelfNumber: 3, category: 'Fruits' },
  // Aisle 3 - Vegetables
  { name: 'Tomatoes', aliases: ['tomato'], aisleNumber: 3, shelfNumber: 1, category: 'Vegetables' },
  { name: 'Potatoes', aliases: ['potato'], aisleNumber: 3, shelfNumber: 2, category: 'Vegetables' },
  { name: 'Onions', aliases: ['onion'], aisleNumber: 3, shelfNumber: 2, category: 'Vegetables' },
  { name: 'Carrots', aliases: ['carrot'], aisleNumber: 3, shelfNumber: 3, category: 'Vegetables' },
  // Aisle 4 - Grocery
  { name: 'Rice', aliases: ['basmati rice', 'white rice'], aisleNumber: 4, shelfNumber: 1, category: 'Grocery' },
  { name: 'Bread', aliases: ['loaf', 'brown bread'], aisleNumber: 4, shelfNumber: 3, category: 'Grocery' },
  { name: 'Sugar', aliases: ['sugar bag'], aisleNumber: 4, shelfNumber: 2, category: 'Grocery' },
  { name: 'Cooking Oil', aliases: ['oil', 'vegetable oil'], aisleNumber: 4, shelfNumber: 2, category: 'Grocery' },
  { name: 'Pasta', aliases: ['noodles', 'spaghetti'], aisleNumber: 4, shelfNumber: 3, category: 'Grocery' },
  // Aisle 5 - Personal Care
  { name: 'Shampoo', aliases: ['hair wash', 'hair shampoo'], aisleNumber: 5, shelfNumber: 1, category: 'Personal Care' },
  { name: 'Soap', aliases: ['bath soap', 'hand soap'], aisleNumber: 5, shelfNumber: 1, category: 'Personal Care' },
  { name: 'Toothpaste', aliases: ['tooth paste', 'dental paste'], aisleNumber: 5, shelfNumber: 2, category: 'Personal Care' },
  { name: 'Toothbrush', aliases: ['tooth brush', 'dental brush'], aisleNumber: 5, shelfNumber: 2, category: 'Personal Care' },
  { name: 'Deodorant', aliases: ['underarm roll on', 'deodorant stick'], aisleNumber: 5, shelfNumber: 3, category: 'Personal Care' },
];

export const PRODUCT_CATEGORIES = ['Dairy', 'Fruits', 'Vegetables', 'Grocery', 'Personal Care'];

const STORE_DEFINITIONS = [
  {
    id: 'freshmart-central',
    name: 'FreshMart Central',
    address: '12 Market Street, Downtown',
    description: 'Full-size neighbourhood supermarket with five clearly marked aisles, including Personal Care.',
    aisles: [
      { number: 1, name: 'Dairy', category: 'Dairy', products: ['Milk', 'Cheese', 'Yogurt', 'Butter', 'Eggs'] },
      { number: 2, name: 'Fruits', category: 'Fruits', products: ['Apples', 'Bananas', 'Oranges', 'Grapes'] },
      { number: 3, name: 'Vegetables', category: 'Vegetables', products: ['Tomatoes', 'Potatoes', 'Onions', 'Carrots'] },
      { number: 4, name: 'Grocery', category: 'Grocery', products: ['Rice', 'Bread', 'Sugar', 'Cooking Oil', 'Pasta'] },
      { number: 5, name: 'Personal Care', category: 'Personal Care', products: ['Shampoo', 'Soap', 'Toothpaste', 'Toothbrush', 'Deodorant'] },
    ],
  },
  {
    id: 'green-valley-market',
    name: 'Green Valley Market',
    address: '48 Oak Avenue, Westside',
    description: 'Community grocery store with five accessible aisles for dairy, produce, pantry and personal care.',
    aisles: [
      { number: 1, name: 'Dairy & Eggs', category: 'Dairy', products: ['Milk', 'Cheese', 'Yogurt', 'Butter', 'Eggs'] },
      { number: 2, name: 'Fresh Fruits', category: 'Fruits', products: ['Apples', 'Bananas', 'Oranges', 'Grapes'] },
      { number: 3, name: 'Vegetables', category: 'Vegetables', products: ['Tomatoes', 'Potatoes', 'Onions', 'Carrots'] },
      { number: 4, name: 'Pantry & Grocery', category: 'Grocery', products: ['Rice', 'Bread', 'Sugar', 'Cooking Oil', 'Pasta'] },
      { number: 5, name: 'Personal Care', category: 'Personal Care', products: ['Shampoo', 'Soap', 'Toothpaste', 'Toothbrush', 'Deodorant'] },
    ],
  },
  {
    id: 'citymart-express',
    name: 'CityMart Express',
    address: '5 Station Road, City Centre',
    description: 'Compact express supermarket with five step-free accessible aisles.',
    aisles: [
      { number: 1, name: 'Dairy', category: 'Dairy', products: ['Milk', 'Cheese', 'Yogurt', 'Butter', 'Eggs'] },
      { number: 2, name: 'Fruits & Vegetables', category: 'Fruits', products: ['Apples', 'Bananas', 'Oranges', 'Grapes', 'Tomatoes', 'Potatoes', 'Onions', 'Carrots'] },
      { number: 3, name: 'Grocery', category: 'Grocery', products: ['Rice', 'Sugar', 'Cooking Oil', 'Pasta'] },
      { number: 4, name: 'Bakery & Grocery', category: 'Grocery', products: ['Bread', 'Pasta'] },
      { number: 5, name: 'Personal Care', category: 'Personal Care', products: ['Shampoo', 'Soap', 'Toothpaste', 'Toothbrush', 'Deodorant'] },
    ],
  },
];

/** Template used when a shopper adds a new store in the app. */
export const NEW_STORE_TEMPLATE = {
  aisles: [
    { number: 1, name: 'Dairy', category: 'Dairy', products: ['Milk', 'Cheese', 'Yogurt', 'Butter', 'Eggs'] },
    { number: 2, name: 'Fruits', category: 'Fruits', products: ['Apples', 'Bananas', 'Oranges', 'Grapes'] },
    { number: 3, name: 'Vegetables', category: 'Vegetables', products: ['Tomatoes', 'Potatoes', 'Onions', 'Carrots'] },
    { number: 4, name: 'Grocery', category: 'Grocery', products: ['Rice', 'Bread', 'Sugar', 'Cooking Oil', 'Pasta'] },
    { number: 5, name: 'Personal Care', category: 'Personal Care', products: ['Shampoo', 'Soap', 'Toothpaste', 'Toothbrush', 'Deodorant'] },
  ],
};

/**
 * Builds the coordinate map for a store deterministically.
 * Main corridor: x=0, y=0..(4 * aisleCount)
 * Aisle i: horizontal corridor at y=4*i from x=0 to x=8
 * Shelf j of aisle i: north side of that aisle at x=2*(j-1)+2, y=4*i+1.4
 */
export function buildStoreLayout(definition) {
  const nodes = [];
  const edges = [];
  const aisles = [];
  const shelves = [];
  const products = [];

  const addNode = (id, x, y, label, type, aisleNumber = null, shelfNumber = null, accessible = 0) => {
    nodes.push({ id, storeId: definition.id, x, y, label, type, aisleNumber, shelfNumber, accessible });
  };
  const addEdge = (from, to) => {
    edges.push({ storeId: definition.id, from, to });
  };

  // Main step-free corridor runs north from the entrance to the exit.
  addNode('entrance', 0, 0, 'Store Entrance', 'entrance', null, null, 1);
  addNode('information-desk', 0, 2, 'Information Desk', 'landmark', null, null, 1);
  addEdge('entrance', 'information-desk');

  const productByName = Object.fromEntries(DEFAULT_PRODUCTS.map((p) => [p.name.toLowerCase(), p]));

  definition.aisles.forEach((aisle, idx) => {
    const y = (idx + 1) * 4;
    const mainNode = `main-${aisle.number}`;
    addNode(mainNode, 0, y, `Aisle ${aisle.number} Entrance`, 'aisle', aisle.number, null, 1);
    addEdge(idx === 0 ? 'information-desk' : `main-${idx}`, mainNode);

    // Aisle corridor nodes going east
    addNode(`A${aisle.number}-1`, 4, y, `Aisle ${aisle.number} Middle`, 'aisle', aisle.number, null, 1);
    addNode(`A${aisle.number}-2`, 8, y, `Aisle ${aisle.number} Far End`, 'aisle', aisle.number, null, 1);
    addEdge(mainNode, `A${aisle.number}-1`);
    addEdge(`A${aisle.number}-1`, `A${aisle.number}-2`);

    aisles.push({
      id: `${definition.id}-aisle-${aisle.number}`,
      storeId: definition.id,
      number: aisle.number,
      name: aisle.name,
      category: aisle.category,
      x: 0,
      y,
    });

    // Three shelves per aisle along the northern side
    for (let shelfNumber = 1; shelfNumber <= 3; shelfNumber++) {
      const x = 2 * shelfNumber;
      const shelfNode = `S${aisle.number}-${shelfNumber}`;
      const anchor = shelfNumber === 1 ? mainNode : `A${aisle.number}-${shelfNumber - 1}`;
      addNode(shelfNode, x, y + 1.4, `Aisle ${aisle.number}, Shelf ${shelfNumber}`, 'shelf', aisle.number, shelfNumber, 1);
      addEdge(anchor, shelfNode);

      shelves.push({
        id: `${definition.id}-s${aisle.number}-${shelfNumber}`,
        storeId: definition.id,
        aisleNumber: aisle.number,
        shelfNumber,
        label: `Aisle ${aisle.number}, Shelf ${shelfNumber}`,
        nodeId: shelfNode,
        x,
        y: y + 1.4,
      });

      // Distribute this aisle's products across its 3 shelves
      aisle.products.forEach((productName, productIndex) => {
        const assignedShelf = ((productIndex + 1) % 3) + 1;
        if (assignedShelf !== shelfNumber) return;
        const base = productByName[productName.toLowerCase()];
        products.push({
          id: `${definition.id}-${productName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          storeId: definition.id,
          name: productName,
          aliases: base ? base.aliases : [],
          category: aisle.category,
          aisleNumber: aisle.number,
          shelfNumber,
          nodeId: shelfNode,
        });
      });
    }
  });

  // Exit, checkout counters and accessible landmarks at the north end.
  const lastMain = `main-${definition.aisles[definition.aisles.length - 1].number}`;
  const exitY = (definition.aisles.length + 1) * 4;
  addNode('exit', 0, exitY, 'Store Exit', 'exit', null, null, 1);
  addNode('checkout-1', 3, exitY, 'Checkout Counter 1', 'checkout', null, null, 1);
  addNode('checkout-2', 6, exitY, 'Checkout Counter 2', 'checkout', null, null, 1);
  addNode('accessible-rest-area', 8, 2, 'Accessible Rest Area', 'landmark', null, null, 1);
  addEdge(lastMain, 'exit');
  addEdge('exit', 'checkout-1');
  addEdge('checkout-1', 'checkout-2');
  addEdge('A1-2', 'accessible-rest-area');

  return { definition, nodes, edges, aisles, shelves, products };
}

export const STORE_LAYOUTS = STORE_DEFINITIONS.map(buildStoreLayout);

export const PRODUCT_CATALOG = DEFAULT_PRODUCTS;

/** Build a complete mapped layout for a shopper-added store. */
export function createNewStoreDefinition({ name, address, description }) {
  return {
    id: `store-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: String(name).trim(),
    address: String(address || 'Address not set').trim(),
    description: String(description || 'Shopper-added store with a standard accessible five-aisle layout.').trim(),
    aisles: NEW_STORE_TEMPLATE.aisles,
  };
}
