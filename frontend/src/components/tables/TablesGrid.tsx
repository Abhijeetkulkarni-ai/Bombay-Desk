
"use client";

import type {
  RestaurantTable,
  TableStatus,
} from "@/lib/api/tables";

import { TableCard } from "./TableCard";

type Props = {
  tables: RestaurantTable[];
  actionLoading: string | null;
  selectedTable: RestaurantTable | null;
  showMenu: string | null;
  onSelect: (table: RestaurantTable) => void;
  onMenu: (id: string | null) => void;
  onEdit: (table: RestaurantTable) => void;
  onStatus: (table: RestaurantTable, status: TableStatus) => void;
  onDelete: (table: RestaurantTable) => void;
  onStartOrder: (table: RestaurantTable) => void;
};

export function TablesGrid(props: Props) {
  return (
    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {props.tables.map((table) => (
        <TableCard
          key={table.id}
          table={table}
          busy={props.actionLoading === table.id}
          selected={props.selectedTable?.id === table.id}
          menuOpen={props.showMenu === table.id}
          onSelect={() => props.onSelect(table)}
          onMenu={() =>
            props.onMenu(
              props.showMenu === table.id ? null : table.id,
            )
          }
          onEdit={() => props.onEdit(table)}
          onStatus={(status) => props.onStatus(table, status)}
          onDelete={() => props.onDelete(table)}
          onStartOrder={() => props.onStartOrder(table)}
        />
      ))}
    </div>
  );
}
