import React from 'react';
import clsx from 'clsx';
import Spinner from './Spinner';

export const Table = ({
  columns = [],
  data = [],
  isLoading = false,
  emptyMessage = 'No records found',
  onRowClick,
  className = '',
}) => {
  return (
    <div className={clsx('overflow-x-auto rounded-xl border border-gray-200/80 bg-white shadow-sm', className)}>
      <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
        <thead className="bg-slate-50/80 sticky top-0 z-10">
          <tr>
            {columns.map((col, idx) => (
              <th
                key={col.key || idx}
                scope="col"
                className={clsx(
                  'px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-600',
                  col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left',
                  col.headerClassName
                )}
                style={col.width ? { width: col.width } : {}}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 bg-white">
          {isLoading ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-12 text-center">
                <div className="flex flex-col items-center justify-center gap-2">
                  <Spinner size="md" />
                  <span className="text-xs text-slate-500">Loading data...</span>
                </div>
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-12 text-center text-sm text-slate-500"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, rowIdx) => (
              <tr
                key={row.id || rowIdx}
                onClick={() => onRowClick && onRowClick(row)}
                className={clsx(
                  'transition-colors',
                  rowIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50',
                  onRowClick ? 'cursor-pointer hover:bg-blue-50/40' : 'hover:bg-slate-50/80'
                )}
              >
                {columns.map((col, colIdx) => {
                  const cellValue = col.accessor
                    ? typeof col.accessor === 'function'
                      ? col.accessor(row)
                      : row[col.accessor]
                    : null;

                  return (
                    <td
                      key={col.key || colIdx}
                      className={clsx(
                        'px-4 py-3 text-slate-700 whitespace-nowrap',
                        col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left',
                        col.cellClassName
                      )}
                    >
                      {col.render ? col.render(cellValue, row, rowIdx) : cellValue ?? '—'}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default Table;
