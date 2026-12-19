
/**
 * Bombay Desk — Onboarding Schema
 *
 * Shared frontend onboarding contract.
 *
 * The browser never sends server-managed database fields:
 * - restaurant_tables: id, branch_id, status, timestamps
 * - menu_categories: id, restaurant_id, branch_id, timestamps
 * - menu_items: id, restaurant_id, branch_id, category_id, timestamps
 */

/* -------------------------------------------------------------------------- */
/* TABLES                                                                     */
/* -------------------------------------------------------------------------- */

export const TABLE_SECTIONS = [
  "Indoor",
  "Outdoor",
  "Rooftop",
  "Family",
  "Private",
  "Bar",
] as const;

export const TABLE_SHAPES = [
  "square",
  "round",
  "rectangle",
] as const;

export type TableSection = (typeof TABLE_SECTIONS)[number];
export type TableShape = (typeof TABLE_SHAPES)[number];

export type RestaurantTableInput = {
  table_number: string;
  capacity: number;
  section: TableSection | string;
  shape: TableShape | string;
  position_x: number;
  position_y: number;
  width: number;
  height: number;
};

/**
 * Four tables per row on a 0–100 percentage-based floor canvas.
 */
export function tableLayout(index: number) {
  const column = index % 4;
  const row = Math.floor(index / 4);

  return {
    position_x: 10 + column * 22,
    position_y: 10 + row * 22,
    width: 18,
    height: 18,
  };
}

/**
 * Returns the next unused default table number.
 */
export function nextTableNumber(existing: string[]) {
  const taken = new Set(
    existing.map((value) => value.trim().toLowerCase()),
  );

  let n = existing.length + 1;

  while (taken.has(`table ${n}`)) {
    n += 1;
  }

  return `Table ${n}`;
}

/* -------------------------------------------------------------------------- */
/* MENU CATEGORIES                                                            */
/* -------------------------------------------------------------------------- */

export const DEFAULT_CATEGORY_NAMES = [
  "Starters",
  "Main Course",
  "Desserts",
  "Beverages",
] as const;

export type MenuCategoryInput = {
  name: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
};

/* -------------------------------------------------------------------------- */
/* MENU ITEMS                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Must match public.menu_item_type in PostgreSQL.
 */
export const MENU_ITEM_TYPES = [
  "veg",
  "non_veg",
  "egg",
] as const;

export type MenuItemType = (typeof MENU_ITEM_TYPES)[number];

export type MenuItemInput = {
  name: string;

  /** Category name; the backend resolves this to category_id. */
  category: string;

  description: string;
  price: number;
  tax: number;
  type: MenuItemType;
  available: boolean;
};

/* -------------------------------------------------------------------------- */
/* RESTAURANT                                                                 */
/* -------------------------------------------------------------------------- */

export type RestaurantOnboardingInput = {
  name: string;
  type: string;
  phone: string;
  email: string;
};

export type LocationOnboardingInput = {
  address: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
};

export type BusinessOnboardingInput = {
  gstEnabled: boolean;
  gstNumber: string;
  currency: string;
  timezone: string;
};

/* -------------------------------------------------------------------------- */
/* STAFF                                                                      */
/* -------------------------------------------------------------------------- */

export type StaffOnboardingInput = {
  name: string;
  role: string;
  email: string;
  phone: string;
};

/* -------------------------------------------------------------------------- */
/* FULL ONBOARDING REQUEST                                                    */
/* -------------------------------------------------------------------------- */

export type OnboardingPayload = {
  /**
   * Stable UUID for one intentional restaurant onboarding operation.
   *
   * Reuse this ID for network retries and page refreshes.
   * Generate a NEW ID only when intentionally starting another restaurant.
   */
  onboardingRequestId: string;

  restaurant: RestaurantOnboardingInput;
  location: LocationOnboardingInput;
  business: BusinessOnboardingInput;

  tables: RestaurantTableInput[];
  menuCategories: MenuCategoryInput[];
  menuItems: MenuItemInput[];

  staff: StaffOnboardingInput[];
};
