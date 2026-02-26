/*
  Warnings:

  - You are about to drop the column `fasility` on the `kosfacility` table. All the data in the column will be lost.
  - Added the required column `updatedAt` to the `book` table without a default value. This is not possible if the table is not empty.
  - Added the required column `facility` to the `kosfacility` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `book` ADD COLUMN `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `updatedAt` DATETIME(3) NOT NULL;

-- AlterTable
ALTER TABLE `kosfacility` DROP COLUMN `fasility`,
    ADD COLUMN `facility` VARCHAR(191) NOT NULL;
