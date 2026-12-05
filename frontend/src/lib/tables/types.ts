
import type {
  RestaurantBranch,
  RestaurantTable,
  TableStatus,
  FloorObject,
  FloorObjectInput,
  FloorObjectType,
} from "@/lib/api/tables";

export type TableFilter =
  | "all"
  | "available"
  | "occupied"
  | "reserved"
  | "cleaning"
  | "out_of_service";

export type ModalMode = "create" | "edit" | null;

export type FloorTableShape = "square" | "rectangle" | "round";

export type FloorTableLayout = {
  section: string | null;
  shape: FloorTableShape;
  position_x: number;
  position_y: number;
  width: number;
  height: number;
};

export type TableForm = {
  table_number: string;
  capacity: number;
  status: TableStatus;
};

export type TableCounts = {
  total: number;
  available: number;
  occupied: number;
  reserved: number;
  cleaning: number;
  outOfService: number;
};

export type FloorTable = RestaurantTable & {
  section?: string | null;
  shape?: FloorTableShape | null;
  position_x?: number | null;
  position_y?: number | null;
  width?: number | null;
  height?: number | null;
};

export type TablesHook = {
  tables: RestaurantTable[];
  filteredTables: RestaurantTable[];
  branch: RestaurantBranch | null;
  branchId: string | null;
  loading: boolean;
  refreshing: boolean;
  saving: boolean;
  actionLoading: string | null;
  layoutSavingId: string | null;
  error: string | null;
  success: string | null;
  filter: TableFilter;
  setFilter: (value: TableFilter) => void;
  search: string;
  setSearch: (value: string) => void;
  selectedTable: RestaurantTable | null;
  setSelectedTable: (value: RestaurantTable | null) => void;
  modalMode: ModalMode;
  form: TableForm;
  setForm: React.Dispatch<React.SetStateAction<TableForm>>;
  showMenu: string | null;
  setShowMenu: (value: string | null) => void;
  counts: TableCounts;
  loadTables: (showRefreshLoader?: boolean) => Promise<void>;
  openCreateModal: () => void;
  openEditModal: (table: RestaurantTable) => void;
  closeModal: () => void;
  handleCreate: () => Promise<void>;
  handleUpdate: () => Promise<void>;
  handleLayoutChange: (
    table: RestaurantTable,
    layout: FloorTableLayout,
  ) => Promise<void>;
  handleStatusChange: (
    table: RestaurantTable,
    status: TableStatus,
  ) => Promise<void>;
  handleStartOrder: (table: RestaurantTable) => Promise<void>;
  handleDelete: (table: RestaurantTable) => Promise<void>;
  setError: (value: string | null) => void;
  setSuccess: (value: string | null) => void;
};

export type {
  FloorObject,
  FloorObjectInput,
  FloorObjectType,
};
