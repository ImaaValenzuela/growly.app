import type { ReactNode } from 'react';

export type CrudFieldType = 'text' | 'number' | 'date' | 'select' | 'textarea';

export type CrudField<T> = {
  key: keyof T & string;
  label: string;
  type: CrudFieldType;
  required?: boolean;
  step?: string;
  placeholder?: string;
  options?: string[] | (() => string[]);
  default?: () => string | number;
  transform?: (v: string) => string;
};

export type CrudColumn<T> = {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
};

export type CrudRow = { id: string };
