import { useState, type ReactNode } from 'react';
import { useTable, type Column, type ColumnFiltersState, type ColumnVisibilityState, type RowData, type SortingState } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ChevronsUpDown, Columns3, EyeOff } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { adminTableFeatures, type AdminColumnDef } from '@/pages/admin/components/AdminTableConfig';

/** Cabecera ordenable con menú shadcn (asc/desc/ocultar), accesible por teclado. */
export function AdminColumnHeader<T extends RowData>({
  column,
  title,
  className,
}: {
  column: Column<typeof adminTableFeatures, T, any>;
  title: string;
  className?: string;
}) {
  if (!column.getCanSort()) return <span className={className}>{title}</span>;
  const sorted = column.getIsSorted();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="xs"
            className={`-mx-1.5 h-auto gap-1 px-1.5 py-1 font-medium uppercase tracking-wide text-muted-foreground hover:text-foreground ${className ?? ''}`}
          />
        }
      >
        {title}
        {sorted === 'asc' ? <ArrowUp className="size-3" /> : sorted === 'desc' ? <ArrowDown className="size-3" /> : <ChevronsUpDown className="size-3 opacity-70" />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Ordenar por {title}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => column.toggleSorting(false)}>Ascendente</DropdownMenuItem>
        <DropdownMenuItem onClick={() => column.toggleSorting(true)}>Descendente</DropdownMenuItem>
        {column.getCanHide() && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => column.toggleVisibility(false)}>
              <EyeOff className="size-4" /> Ocultar columna
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Selector de visibilidad de columnas, siguiendo DataTableViewOptions de shadcn. */
export function AdminColumnOptions<T extends RowData>({
  table,
}: {
  table: ReturnType<typeof useTable<typeof adminTableFeatures, T>>;
}) {
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger render={<span className="inline-flex" />}>
          <DropdownMenuTrigger render={<Button variant="outline" size="icon-sm" aria-label="Columnas" />}>
            <Columns3 className="size-4" />
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>Columnas</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Columnas visibles</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {table.getAllColumns().filter((column) => column.getCanHide()).map((column) => (
            <DropdownMenuCheckboxItem
              key={column.id}
              checked={column.getIsVisible()}
              onCheckedChange={(value) => column.toggleVisibility(!!value)}
            >
              {column.columnDef.meta?.label ?? (typeof column.columnDef.header === 'string' ? column.columnDef.header : column.id)}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export type AdminDataTableProps<T extends RowData> = {
  columns: AdminColumnDef<T>[];
  data: T[];
  getRowId?: (row: T, index: number) => string;
  /** Filtro local sobre las filas cargadas; se usa en tablas sin búsqueda en servidor. */
  filterColumn?: string;
  filterPlaceholder?: string;
  toolbar?: ReactNode;
  footer?: ReactNode;
  emptyMessage?: string;
  minWidth?: string;
  rowClassName?: (row: T) => string | undefined;
};

/**
 * Tabla de datos de administración basada en el patrón data-table de shadcn
 * (TanStack Table v9 + primitivas `Table` y `DropdownMenu`).
 * La paginación y la búsqueda de servidor se mantienen en cada página.
 */
export function AdminDataTable<T extends RowData>({
  columns,
  data,
  getRowId,
  filterColumn,
  filterPlaceholder = 'Filtrar filas…',
  toolbar,
  footer,
  emptyMessage = 'No hay resultados.',
  minWidth = 'min-w-[900px]',
  rowClassName,
}: AdminDataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({});

  const table = useTable({
    features: adminTableFeatures,
    data,
    columns,
    getRowId,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    state: { sorting, columnFilters, columnVisibility },
    defaultColumn: { sortFn: 'auto' },
  });

  const filterValue = filterColumn ? (table.getColumn(filterColumn)?.getFilterValue() as string ?? '') : '';

  return (
    <div className="flex flex-col gap-3">
      {(filterColumn || toolbar || table.getAllColumns().some((column) => column.getCanHide())) && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {filterColumn && (
            <Input
              type="search"
              value={filterValue}
              onChange={(event) => table.getColumn(filterColumn)?.setFilterValue(event.target.value)}
              placeholder={filterPlaceholder}
              aria-label={filterPlaceholder}
              className="h-8 w-56 max-w-full"
            />
          )}
          {toolbar}
          <AdminColumnOptions table={table} />
        </div>
      )}
      <Table className={`w-full ${minWidth} text-left text-sm`}>
        <TableHeader className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id} className="h-auto px-0 py-2 pr-3 last:pr-0">
                  {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                className={rowClassName?.(row.original) ?? 'border-b border-border/70 last:border-b-0'}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className="p-0 py-[10px] pr-3 last:pr-0">
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="py-8 text-center text-muted-foreground">
                {emptyMessage}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {footer}
    </div>
  );
}
