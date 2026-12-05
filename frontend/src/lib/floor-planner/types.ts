export const FLOOR_OBJECT_TYPES = [
  "wall",
  "partition",
  "door",
  "window",
  "chair",
  "booth",
  "sofa",
  "counter",
  "bar",
  "plant",
  "entrance",
  "emergency_exit",
  "decor",
  "column",
] as const;

export type FloorObjectType =
  (typeof FLOOR_OBJECT_TYPES)[number];

export type FloorObjectProperties = {
  color?: string;
  fill?: string;
  stroke?: string;
  thickness?: number;
  doorStyle?: "single" | "double" | "sliding";
  doorSwing?: "left" | "right" | "inward" | "outward";
  furnitureStyle?: string;
  material?: string;
  opacity?: number;
  locked?: boolean;
  [key: string]: string | number | boolean | undefined;
};

export type RestaurantFloorObject = {
  id: string;
  branch_id: string;
  object_type: FloorObjectType;
  label: string | null;
  section: string;
  position_x: number;
  position_y: number;
  width: number;
  height: number;
  rotation: number;
  z_index: number;
  properties: FloorObjectProperties;
  created_at: string;
  updated_at: string;
};

export type FloorObjectLayout = Pick<
  RestaurantFloorObject,
  | "object_type"
  | "label"
  | "section"
  | "position_x"
  | "position_y"
  | "width"
  | "height"
  | "rotation"
  | "z_index"
  | "properties"
>;

export type CreateFloorObjectInput = Omit<
  FloorObjectLayout,
  "section" | "position_x" | "position_y" | "width" | "height" |
  "rotation" | "z_index" | "properties"
> & {
  section?: string;
  position_x?: number;
  position_y?: number;
  width?: number;
  height?: number;
  rotation?: number;
  z_index?: number;
  properties?: FloorObjectProperties;
};

export type UpdateFloorObjectInput =
  Partial<FloorObjectLayout>;