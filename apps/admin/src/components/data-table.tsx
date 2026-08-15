import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ChevronsLeft, ChevronsRight, Inbox, Search } from 'lucide-react';
import { useState } from 'react';
import { Button, EmptyState, Input } from './ui';

export function DataTable<T>({ data, columns, searchPlaceholder = '搜索当前列表…', toolbar, emptyTitle = '暂无数据', emptyDescription = '当前筛选条件下没有可展示的记录。' }: {
  data: T[];
  columns: ColumnDef<T>[];
  searchPlaceholder?: string;
  toolbar?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  return (
    <div className="data-table-shell">
      <div className="table-toolbar">
        <label className="table-search"><Search size={17} /><Input value={globalFilter} onChange={(event) => setGlobalFilter(event.target.value)} placeholder={searchPlaceholder} /></label>
        <div className="toolbar-spacer" />
        {toolbar}
      </div>
      <div className="table-scroll">
        <table className="data-table">
          <thead>{table.getHeaderGroups().map((group) => <tr key={group.id}>{group.headers.map((header) => <th key={header.id} onClick={header.column.getCanSort() ? header.column.getToggleSortingHandler() : undefined} className={header.column.getCanSort() ? 'sortable' : ''}>
            <span>{header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}{header.column.getIsSorted() === 'asc' ? <ArrowUp size={13} /> : header.column.getIsSorted() === 'desc' ? <ArrowDown size={13} /> : null}</span>
          </th>)}</tr>)}</thead>
          <tbody>{table.getRowModel().rows.map((row) => <tr key={row.id}>{row.getVisibleCells().map((cell) => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}</tr>)}</tbody>
        </table>
        {!table.getRowModel().rows.length && <EmptyState icon={<Inbox size={26} />} title={emptyTitle} description={emptyDescription} />}
      </div>
      <footer className="table-footer">
        <span>共 {table.getFilteredRowModel().rows.length} 条记录 · 第 {table.getState().pagination.pageIndex + 1} / {Math.max(table.getPageCount(), 1)} 页</span>
        <div><Button variant="outline" size="icon" onClick={() => table.firstPage()} disabled={!table.getCanPreviousPage()}><ChevronsLeft size={16} /></Button><Button variant="outline" size="icon" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>‹</Button><Button variant="outline" size="icon" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>›</Button><Button variant="outline" size="icon" onClick={() => table.lastPage()} disabled={!table.getCanNextPage()}><ChevronsRight size={16} /></Button></div>
      </footer>
    </div>
  );
}
