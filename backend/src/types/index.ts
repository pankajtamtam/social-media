export type { AuthenticatedUser } from './express';

export interface PageParams {
  page: number;
  pageSize: number;
}

export interface PageMeta extends PageParams {
  total: number;
  totalPages: number;
}

export interface Paged<T> {
  data: T[];
  meta: PageMeta;
}

export interface SortField {
  field: string;
  direction: 'asc' | 'desc';
}
