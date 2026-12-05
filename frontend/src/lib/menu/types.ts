import type { MenuCategory, MenuItem } from "@/lib/api/menu";

export type { MenuCategory, MenuItem };
export type FoodType = "Veg" | "Non-Veg";
export type AvailabilityFilter = "all" | "available" | "unavailable";

export type MenuItemForm = {
  name: string;
  description: string;
  category_id: string;
  price: string;
  tax_rate: string;
  item_type: FoodType;
  is_available: boolean;
  is_popular: boolean;
  image_file: File | null;
};

export type MenuStatsData = {
  totalItems: number;
  availableItems: number;
  popularItems: number;
  categories: number;
};