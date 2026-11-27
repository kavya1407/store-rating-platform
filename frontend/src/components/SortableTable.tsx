import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import React from 'react';
import { SortOrder } from '../types';

export interface ColumnDef<T> {
  key: string;
  label: string;
  sortKey?: string;
  render: (row: T) => React.ReactNode;
}

interface SortableTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  rowKey: (row: T) => string | number;
  sortBy: string;
  sortOrder: SortOrder;
  onSort: (sortKey: string) => void;
  loading?: boolean;
  emptyMessage?: string;
}

export function SortableTable<T>({
  columns,
  data,
  rowKey,
  sortBy,
  sortOrder,
  onSort,
  loading = false,
  emptyMessage = 'No records found.',
}: SortableTableProps<T>) {
  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            {columns.map((col) => {
              const isSortable = Boolean(col.sortKey);
              const isActive = col.sortKey === sortBy;
              return (
                <th key={col.key}>
                  {isSortable ? (
                    <button
                      type="button"
                      className={`sort-btn ${isActive ? 'active' : ''}`}
                      onClick={() => onSort(col.sortKey!)}
                    >
                      <span>{col.label}</span>
                      {isActive ? (
                        sortOrder === 'asc' ? (
                          <ArrowUp size={14} />
                        ) : (
                          <ArrowDown size={14} />
                        )
                      ) : (
                        <ArrowUpDown size={14} style={{ opacity: 0.45 }} />
                      )}
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={columns.length} className="empty-state">
                Loading...
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="empty-state">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((col) => (
                  <td key={col.key}>{col.render(row)}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
