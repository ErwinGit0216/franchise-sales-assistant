/**
 * The fixed lists printed on the store's forms. This is the only place to correct an item name, price or pack size.
 * Names: worked out from the forms and the brand's public menus.
 */
export type SalesItem = { row: number; code: string; name: string; price: number; category: 'waffle' | 'drink' | 'combo' | 'add-on' };

const FLAVORS: [string, string, number][] = [
  ['P', 'Plain', 40], ['XO', 'Chocolate', 55], ['C', 'Cheese', 60], ['PB', 'Peanut Butter', 60], ['CAR', 'Caramel', 55],
  ['SB', 'Strawberry', 60], ['BB', 'Blueberry', 60], ['CUS', 'Custard', 65], ['MP', 'Mango Peach', 60], ['HZ', 'Hazelnut', 65],
  ['CC', 'Cream Cheese', 70], ['FB/CAR', 'French Butter Caramel', 70], ['BXO', 'Banana Chocolate', 75], ['BCAR', 'Banana Caramel', 75],
  ['BPB', 'Banana Peanut Butter', 80], ['XOPB', 'Chocolate Peanut Butter', 75], ['XOCUS', 'Chocolate Custard', 80], ['C&C', 'Cookies & Cream', 80],
  ['BB/B', 'Blueberry Banana', 80], ['SB/B', 'Strawberry Banana', 85], ['SBCUS', 'Strawberry Custard', 85], ['BCUS', 'Banana Custard', 85],
  ['BBCUS', 'Blueberry Custard', 80], ['XOCAR', 'Chocolate Caramel', 70], ['BHZ', 'Banana Hazelnut', 85], ['SBPB', 'Strawberry Peanut Butter', 80],
  ['BBCC', 'Blueberry Cream Cheese', 90], ['SBCC', 'Strawberry Cream Cheese', 90], ['MPCC', 'Mango Peach Cream Cheese', 90],
  ['XOHZ', 'Chocolate Hazelnut', 80], ['XOCC', 'Chocolate Cream Cheese', 85], ['BB/BCUS', 'Blueberry Banana Custard', 105],
  ['XOBPB', 'Chocolate Banana Peanut Butter', 95], ['XOBCAR', 'Chocolate Banana Caramel', 90], ['XOBHZ', 'Chocolate Banana Hazelnut', 100],
  ['SMORES', 'Smores', 85], ['SMORES PB', 'Smores Peanut Butter', 95], ['SMORES CAR', 'Smores Caramel', 90],
  ['HC', 'Ham & Cheese', 90], ['CHC', 'Chicken Ham & Cheese', 90], ['HCC', 'Ham & Cream Cheese', 100], ['CHCC', 'Chicken Ham & Cream Cheese', 100],
  ['TG', 'Tuna Garlic', 65], ['TGC', 'Tuna Garlic & Cheese', 85], ['TGCC', 'Tuna Garlic & Cream Cheese', 95],
  ['SEC', 'Scrambled Egg & Cheese', 80], ['SECC', 'Scrambled Egg & Cream Cheese', 90], ['CBC', 'Corned Beef & Cheese', 110],
  ['CBCC', 'Corned Beef & Cream Cheese', 120], ['SCF', 'Spicy Chicken Floss', 75],
];
const DRINKS: [string, string, number][] = [
  ['FBC', 'Hot Coffee', 80], ['FBXO', 'Hot Chocolate Drink', 100], ['FBCPK', 'Coffee Pack', 750], ['IFBC', 'Iced Coffee', 90],
  ['IFBXO', 'Iced Chocolate Drink', 110], ['BW', 'Bottled Water', 25], ['FIT', 'Iced Tea', 60], ['FDC', 'Drip Coffee', 90],
];
const MORE_WAFFLES: [string, string, number][] = [
  ['BRW', 'Brownie', 50], ['BRXO', 'Brownie Chocolate', 65], ['BRCUS', 'Brownie Custard', 75], ['BRCC', 'Brownie Cream Cheese', 80],
  ['BRFB', 'Brownie Fudge Banana', 85], ['BRFM', 'Brownie Fudge Marshmallow', 75], ['BRFMCUS', 'Brownie Fudge Marshmallow Custard', 100],
  ['BRFCC', 'Brownie Fudge Cream Cheese', 95], ['BRFMCC', 'Brownie Fudge Marshmallow Cream Cheese', 105],
  ['WXO', 'White Chocolate', 60], ['WXOCO', 'White Chocolate Oreo', 75],
];
const COMBOS: [string, string, number][] = [
  ['PFBC', 'Plain + Hot Coffee', 110], ['PIFBC', 'Plain + Iced Coffee', 125], ['PFDC', 'Plain + Drip Coffee', 120],
  ['XOFBC', 'Chocolate + Hot Coffee', 125], ['XOIFBC', 'Chocolate + Iced Coffee', 140], ['XOFDC', 'Chocolate + Drip Coffee', 135],
  ['BXOFBC', 'Banana Chocolate + Hot Coffee', 145], ['BXOIFBC', 'Banana Chocolate + Iced Coffee', 160], ['BXOFDC', 'Banana Chocolate + Drip Coffee', 155],
  ['BBCCFBC', 'Blueberry Cream Cheese + Hot Coffee', 160], ['BBCCIFBC', 'Blueberry Cream Cheese + Iced Coffee', 175], ['BBCCFDC', 'Blueberry Cream Cheese + Drip Coffee', 170],
  ['TGCCFBC', 'Tuna Garlic & Cream Cheese + Hot Coffee', 165], ['TGCCIFBC', 'Tuna Garlic & Cream Cheese + Iced Coffee', 180], ['TGCCFDC', 'Tuna Garlic & Cream Cheese + Drip Coffee', 175],
  ['CHCCFBC', 'Chicken Ham & Cream Cheese + Hot Coffee', 170], ['CHCCIFBC', 'Chicken Ham & Cream Cheese + Iced Coffee', 185], ['CHCCFDC', 'Chicken Ham & Cream Cheese + Drip Coffee', 180],
];
const ADD_ONS: [string, string, number][] = [
  ['AO-B', 'Banana', 20], ['AO-O', 'Oreo', 15], ['AO-XO', 'Chocolate', 15], ['AO-PB', 'Peanut Butter', 20], ['AO-CAR', 'Caramel', 15], ['AO-FB', 'French Butter', 15],
  ['AO-EGG', 'Egg', 20], ['AO-CG', 'Crushed Grahams', 10], ['AO-M', 'Marshmallow', 10], ['AO-C', 'Cheese', 20], ['AO-SB', 'Strawberry', 20], ['AO-BB', 'Blueberry', 20],
  ['AO-MP', 'Mango Peach', 20], ['AO-HZ', 'Hazelnut', 25], ['AO-CC', 'Cream Cheese', 30], ['AO-CUS', 'Custard', 25], ['AO-H', 'Ham', 30], ['AO-CH', 'Chicken Ham', 30],
  ['AO-CB', 'Corned Beef', 50], ['AO-TG', 'Tuna Garlic', 25], ['AO-WC', 'White Chocolate', 20],
];

/** In the order of the printed rows 1 to 108 of the Daily Sales Report. */
export const SALES_ITEMS: SalesItem[] = [
  ...FLAVORS.map(([code, name, price]) => ({ code, name, price, category: 'waffle' as const })),
  ...DRINKS.map(([code, name, price]) => ({ code, name, price, category: 'drink' as const })),
  ...MORE_WAFFLES.map(([code, name, price]) => ({ code, name, price, category: 'waffle' as const })),
  ...COMBOS.map(([code, name, price]) => ({ code, name, price, category: 'combo' as const })),
  ...ADD_ONS.map(([code, name, price]) => ({ code, name: `Add-on: ${name}`, price, category: 'add-on' as const })),
].map((x, i) => ({ row: i + 1, ...x }));

/**
 * Stock items of the Daily Operation Report. packSize = how many units one pack really holds, taken from the store's own
 * arithmetic (it differs from the printed SKU for Famous Mix, Wrappers and Grahams). subSize: units in one "subpack" (one banana is 2 servings).
 * orderSize: smallest amount seen in the store's own deliveries, where it differs from packSize (cups 15, water 20, garlic dip 10).
 * local: bought from nearby shops with store cash, so it is not part of the franchisor order.
 */
export type StockItem = { page: 2 | 3; name: string; unit: string; packSize: number; pack: string; subSize?: number; orderSize?: number; local?: boolean };

export const STOCK_ITEMS: StockItem[] = [
  { page: 2, name: 'Famous Mix', unit: 'g', packSize: 2000, pack: 'pack' },
  { page: 2, name: 'Brownie Mix', unit: 'g', packSize: 1000, pack: 'pack' },
  { page: 2, name: 'Famous Wrappers', unit: 'pc', packSize: 20, pack: 'pack' },
  { page: 2, name: 'Chocolate', unit: 'g', packSize: 3000, pack: 'pack' },
  { page: 2, name: 'Peanut Butter', unit: 'g', packSize: 1000, pack: 'jar' },
  { page: 2, name: 'Hazelnut', unit: 'g', packSize: 3000, pack: 'pail' },
  { page: 2, name: 'Custard', unit: 'g', packSize: 1000, pack: 'pack' },
  { page: 2, name: 'Caramel', unit: 'g', packSize: 1000, pack: 'pack' },
  { page: 2, name: 'White Chocolate', unit: 'g', packSize: 3000, pack: 'pail' },
  { page: 2, name: 'Mini White Marshmallow', unit: 'g', packSize: 1000, pack: 'pack' },
  { page: 2, name: 'Crushed Grahams', unit: 'g', packSize: 1000, pack: 'pack' },
  { page: 2, name: 'Crushed Oreo', unit: 'g', packSize: 454, pack: 'pack' },
  { page: 2, name: 'Blueberry', unit: 'g', packSize: 3000, pack: 'pail' },
  { page: 2, name: 'Strawberry', unit: 'g', packSize: 610, pack: 'can' },
  { page: 2, name: 'Mango Peach', unit: 'g', packSize: 630, pack: 'can' },
  { page: 2, name: 'Cream Cheese', unit: 'g', packSize: 2000, pack: 'block' },
  { page: 2, name: 'Cheese Spread', unit: 'g', packSize: 1000, pack: 'pack' },
  { page: 2, name: 'French Butter', unit: 'pc', packSize: 24, pack: 'pack' },
  { page: 2, name: 'Regular Ham', unit: 'pc', packSize: 8, pack: 'pack' },
  { page: 2, name: 'Chicken Ham', unit: 'pc', packSize: 8, pack: 'pack' },
  { page: 2, name: 'Corned Beef', unit: 'g', packSize: 210, pack: 'can' },
  { page: 2, name: 'Spicy Chicken Floss', unit: 'g', packSize: 500, pack: 'pack' },
  { page: 2, name: 'Garlic Dip Mix', unit: 'sachet', packSize: 1, pack: 'pack', orderSize: 10 },
  { page: 2, name: 'Century Tuna', unit: 'g', packSize: 420, pack: 'can' },
  { page: 2, name: 'Mayonnaise', unit: 'gallon', packSize: 1, pack: 'gallon' },
  { page: 2, name: 'Egg', unit: 'pc', packSize: 12, pack: 'tray', local: true },
  { page: 2, name: 'Banana', unit: 'serving', packSize: 2, pack: 'piece', subSize: 2, local: true },
  { page: 2, name: 'Vegetable Oil', unit: 'g', packSize: 2800, pack: 'gallon' },
  { page: 2, name: 'Cocoa Powder', unit: 'g', packSize: 1000, pack: 'pack' },
  { page: 2, name: 'Butter for Brownie', unit: 'g', packSize: 225, pack: 'block' },
  { page: 3, name: 'Famous Blends Coffee', unit: 'sachet', packSize: 15, pack: 'pack' },
  { page: 3, name: 'Famous Blends Chocolate', unit: 'sachet', packSize: 12, pack: 'pack' },
  { page: 3, name: 'Famous House Blend Drip Coffee', unit: 'sachet', packSize: 20, pack: 'pack' },
  { page: 3, name: 'Famous Sugar Syrup', unit: 'ml', packSize: 4600, pack: 'gallon' },
  { page: 3, name: 'Hot Cups', unit: 'pc', packSize: 100, pack: 'set', orderSize: 15 },
  { page: 3, name: 'Hot Cup Lids', unit: 'pc', packSize: 100, pack: 'set', orderSize: 15 },
  { page: 3, name: 'Cold Cups', unit: 'pc', packSize: 100, pack: 'set', orderSize: 15 },
  { page: 3, name: 'Cold Cup Lids', unit: 'pc', packSize: 100, pack: 'set', orderSize: 15 },
  { page: 3, name: 'Famous Iced Tea', unit: 'ml', packSize: 200, pack: 'pack' },
  { page: 3, name: 'Bottled Water', unit: 'pc', packSize: 35, pack: 'set', orderSize: 20 },
];

const key = (s: string) => s.toUpperCase().replace(/[^A-Z0-9&/+]/g, '');
const byCode = new Map(SALES_ITEMS.map((x) => [key(x.code), x]));
const byStock = new Map(STOCK_ITEMS.map((x) => [key(x.name), x]));
export const findSalesItem = (code: string) => byCode.get(key(code));
export const findStockItem = (name: string) => byStock.get(key(name));
