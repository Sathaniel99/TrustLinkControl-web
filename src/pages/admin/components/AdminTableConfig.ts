import {
  columnFilteringFeature,
  columnVisibilityFeature,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  metaHelper,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  type ColumnDef,
  type RowData,
} from '@tanstack/react-table';

export type AdminColumnMeta = { label?: string };

/** Feature set del patrón shadcn data-table sobre TanStack Table v9. */
export const adminTableFeatures = tableFeatures({
  columnFilteringFeature,
  columnVisibilityFeature,
  rowSortingFeature,
  columnMeta: metaHelper<AdminColumnMeta>(),
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text,
  },
});

export type AdminColumnDef<T extends RowData> = ColumnDef<typeof adminTableFeatures, T, any>;

export function createAdminColumnHelper<T extends RowData>() {
  return createColumnHelper<typeof adminTableFeatures, T>();
}
