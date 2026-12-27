import type {
  Category,
  CreateTransactionInput,
  Transaction,
  TransactionType,
} from "@keepitbalance/shared/finance";

export type TransactionFormField = keyof CreateTransactionInput;

export type TransactionFormOptions = {
  categories: Category[];
  today: string;
  transaction?: Transaction;
  onSaved?: () => void;
};

export type TransactionFilters = {
  type?: TransactionType;
  categoryId?: string;
};

export type TransactionListParams = TransactionFilters & {
  month: string;
  page: number;
};
