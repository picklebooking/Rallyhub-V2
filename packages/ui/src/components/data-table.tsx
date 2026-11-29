"use client"

import * as React from "react"
import type {
  ColumnDef,
  ColumnFiltersState,
  RowSelectionState,
  SortingState,
  VisibilityState,
} from "@tanstack/react-table"
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"
import { RiSettings4Line } from "@remixicon/react"

import { Button } from "@workspace/ui/components/button"
import { DataTablePagination } from "@workspace/ui/components/data-table-pagination"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { Input } from "@workspace/ui/components/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

/** Server-side paging: `data` is one page and the parent owns the page state. */
interface DataTableManualPagination {
  pageIndex: number
  pageSize: number
  rowCount: number
  onPaginationChange: (next: { pageIndex: number; pageSize: number }) => void
}

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  filterColumnId?: string
  filterPlaceholder?: string
  noResultsMessage?: string
  pageSizeOptions?: number[]
  manualPagination?: DataTableManualPagination
  /** Dim the rows while a new page loads. */
  isFetching?: boolean
  hideColumnToggle?: boolean
  /** For short lists: show every row and drop the page controls. */
  hidePagination?: boolean
  /** Replaces the row-selection summary under the table. */
  summary?: React.ReactNode
  /** Content for the left of the toolbar when there is no filter input. */
  toolbar?: React.ReactNode
  /** Extra classes for menus that render in a portal (column and page size). */
  popoverClassName?: string
}

function DataTable<TData, TValue>({
  columns,
  data,
  filterColumnId,
  filterPlaceholder = "Filter results...",
  noResultsMessage = "No results.",
  pageSizeOptions,
  manualPagination,
  isFetching,
  hideColumnToggle,
  hidePagination,
  summary,
  toolbar,
  popoverClassName,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  )
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({})
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({})

  const table = useReactTable({
    data,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    ...(manualPagination
      ? {
          manualPagination: true,
          rowCount: manualPagination.rowCount,
          onPaginationChange: (updater) => {
            const current = {
              pageIndex: manualPagination.pageIndex,
              pageSize: manualPagination.pageSize,
            }
            manualPagination.onPaginationChange(
              typeof updater === "function" ? updater(current) : updater
            )
          },
        }
      : {
          getPaginationRowModel: getPaginationRowModel(),
          ...(hidePagination
            ? { initialState: { pagination: { pageIndex: 0, pageSize: 1000 } } }
            : {}),
        }),
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
      ...(manualPagination
        ? {
            pagination: {
              pageIndex: manualPagination.pageIndex,
              pageSize: manualPagination.pageSize,
            },
          }
        : {}),
    },
  })

  const filterColumn = filterColumnId
    ? table.getColumn(filterColumnId)
    : undefined

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {filterColumn ? (
          <Input
            placeholder={filterPlaceholder}
            value={(filterColumn.getFilterValue() as string) ?? ""}
            onChange={(event) =>
              filterColumn.setFilterValue(event.target.value)
            }
            className="w-full sm:max-w-sm"
          />
        ) : (
          (toolbar ?? <div />)
        )}
        {hideColumnToggle ? null : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="sm:ml-auto">
                <RiSettings4Line className="size-4" />
                Columns
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className={popoverClassName}>
              {table
                .getAllColumns()
                .filter((column) => column.getCanHide())
                .map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    className="capitalize"
                    checked={column.getIsVisible()}
                    onCheckedChange={(value) =>
                      column.toggleVisibility(!!value)
                    }
                  >
                    {column.id.replace(/[-_]/g, " ")}
                  </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <div
        className={
          isFetching
            ? "overflow-hidden rounded-md border opacity-70 transition-opacity"
            : "overflow-hidden rounded-md border"
        }
      >
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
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
                  data-state={row.getIsSelected() && "selected"}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  {noResultsMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {hidePagination ? null : (
        <DataTablePagination
          popoverClassName={popoverClassName}
          pageSizeOptions={pageSizeOptions}
          summary={summary}
          table={table}
        />
      )}
    </div>
  )
}

export { DataTable }
export type { DataTableManualPagination }
