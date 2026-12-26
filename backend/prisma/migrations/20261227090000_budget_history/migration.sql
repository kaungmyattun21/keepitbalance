-- Existing limits applied to every month. Keep them as the initial recurring rules.
ALTER TABLE budgets
  ADD COLUMN month VARCHAR(7) NOT NULL DEFAULT '0000-01',
  ADD COLUMN single_month BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN rollover BOOLEAN NOT NULL DEFAULT FALSE,
  ALTER COLUMN amount DROP NOT NULL,
  ADD CONSTRAINT budgets_month_check CHECK (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$');
DROP INDEX budgets_user_id_category_id_key;
CREATE UNIQUE INDEX budgets_user_id_category_id_month_single_month_key
  ON budgets(user_id, category_id, month, single_month);
