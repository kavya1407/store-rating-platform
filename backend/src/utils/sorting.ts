import { SortOrder } from '../types';

export function buildOrderBy(
  sortBy: unknown,
  sortOrder: unknown,
  columnMap: Record<string, string>,
  defaultKey: string
): string {
  const key = typeof sortBy === 'string' && sortBy in columnMap ? sortBy : defaultKey;
  const order: SortOrder =
    typeof sortOrder === 'string' && sortOrder.toLowerCase() === 'desc' ? 'desc' : 'asc';
  const column = columnMap[key];
  return `${column} ${order.toUpperCase()}`;
}
