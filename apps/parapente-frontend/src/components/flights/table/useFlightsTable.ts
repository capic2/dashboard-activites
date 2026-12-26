import {
  useTable,
  stockFeatures,
  sortFn_alphanumeric,
  createColumnHelper,
  createSortedRowModel,
  tableFeatures,
  type SortingState,
  type RowSelectionState,
  type OnChangeFn,
  type StockFeatures,
} from '@tanstack/react-table';
import type { FlightSummary } from '@dashboard-parapente/shared-types';

const features = tableFeatures({
  ...stockFeatures,
  sortedRowModel: createSortedRowModel(),
});

const columnHelper = createColumnHelper<StockFeatures, FlightSummary>();

const columns = columnHelper.columns([
  columnHelper.accessor('flight_date', {
    sortFn: sortFn_alphanumeric, // YYYY-MM-DD format sorts correctly as string
  }),
  columnHelper.accessor('site_name', {
    sortFn: sortFn_alphanumeric,
  }),
  columnHelper.accessor('duration_minutes', {
    sortFn: (rowA, rowB) => {
      const a = rowA.original.duration_minutes ?? -Infinity;
      const b = rowB.original.duration_minutes ?? -Infinity;
      return a - b;
    },
  }),
  columnHelper.accessor('max_altitude_m', {
    sortFn: (rowA, rowB) => {
      const a = rowA.original.max_altitude_m ?? -Infinity;
      const b = rowB.original.max_altitude_m ?? -Infinity;
      return a - b;
    },
  }),
  columnHelper.accessor('distance_km', {
    sortFn: (rowA, rowB) => {
      const a = rowA.original.distance_km ?? -Infinity;
      const b = rowB.original.distance_km ?? -Infinity;
      return a - b;
    },
  }),
]);

interface UseFlightsTableOptions {
  data: FlightSummary[];
  selectionMode: boolean;
  rowSelection: RowSelectionState;
  onRowSelectionChange: OnChangeFn<RowSelectionState>;
  sorting: SortingState;
  onSortingChange: OnChangeFn<SortingState>;
}

export function useFlightsTable({
  data,
  selectionMode,
  rowSelection,
  onRowSelectionChange,
  sorting,
  onSortingChange,
}: UseFlightsTableOptions) {
  const table = useTable({
    features,
    data,
    columns,
    state: {
      sorting,
      rowSelection,
    },
    enableRowSelection: selectionMode,
    manualSorting: true,
    onSortingChange,
    onRowSelectionChange,
    getRowId: (row) => row.id,
  });

  return { table };
}
