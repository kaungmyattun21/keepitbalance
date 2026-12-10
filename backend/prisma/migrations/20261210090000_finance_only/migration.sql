-- DropForeignKey
ALTER TABLE "users" DROP CONSTRAINT "users_grocery_category_id_fkey";

-- DropForeignKey
ALTER TABLE "transactions" DROP CONSTRAINT "transactions_shopping_list_id_fkey";

-- DropForeignKey
ALTER TABLE "ingredients" DROP CONSTRAINT "ingredients_user_id_fkey";

-- DropForeignKey
ALTER TABLE "recipes" DROP CONSTRAINT "recipes_user_id_fkey";

-- DropForeignKey
ALTER TABLE "recipe_images" DROP CONSTRAINT "recipe_images_recipe_id_fkey";

-- DropForeignKey
ALTER TABLE "recipe_ingredients" DROP CONSTRAINT "recipe_ingredients_recipe_id_fkey";

-- DropForeignKey
ALTER TABLE "recipe_ingredients" DROP CONSTRAINT "recipe_ingredients_ingredient_id_fkey";

-- DropForeignKey
ALTER TABLE "pantry_items" DROP CONSTRAINT "pantry_items_user_id_fkey";

-- DropForeignKey
ALTER TABLE "pantry_items" DROP CONSTRAINT "pantry_items_ingredient_id_fkey";

-- DropForeignKey
ALTER TABLE "meal_plan_entries" DROP CONSTRAINT "meal_plan_entries_user_id_fkey";

-- DropForeignKey
ALTER TABLE "meal_plan_entries" DROP CONSTRAINT "meal_plan_entries_recipe_id_fkey";

-- DropForeignKey
ALTER TABLE "shopping_lists" DROP CONSTRAINT "shopping_lists_user_id_fkey";

-- DropForeignKey
ALTER TABLE "shopping_list_items" DROP CONSTRAINT "shopping_list_items_shopping_list_id_fkey";

-- DropForeignKey
ALTER TABLE "shopping_list_items" DROP CONSTRAINT "shopping_list_items_ingredient_id_fkey";

-- DropForeignKey
ALTER TABLE "water_logs" DROP CONSTRAINT "water_logs_user_id_fkey";

-- DropIndex
DROP INDEX "transactions_shopping_list_id_key";

-- AlterTable
ALTER TABLE "users" DROP COLUMN "daily_calorie_goal",
DROP COLUMN "daily_water_goal_ml",
DROP COLUMN "grocery_category_id",
DROP COLUMN "meal_plan_end_date",
DROP COLUMN "meal_plan_start_date";

-- AlterTable
ALTER TABLE "transactions" DROP COLUMN "shopping_list_id";

-- DropTable
DROP TABLE "ingredients";

-- DropTable
DROP TABLE "recipes";

-- DropTable
DROP TABLE "recipe_images";

-- DropTable
DROP TABLE "recipe_ingredients";

-- DropTable
DROP TABLE "pantry_items";

-- DropTable
DROP TABLE "meal_plan_entries";

-- DropTable
DROP TABLE "shopping_lists";

-- DropTable
DROP TABLE "shopping_list_items";

-- DropTable
DROP TABLE "water_logs";

-- DropEnum
DROP TYPE "meal_slot";

-- DropEnum
DROP TYPE "shopping_list_status";

