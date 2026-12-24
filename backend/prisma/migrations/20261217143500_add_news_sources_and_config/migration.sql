-- AlterTable
ALTER TABLE `Post` ADD COLUMN `newsSourceId` INTEGER NULL,
    ADD COLUMN `pinned` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `sourceName` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `NewsSource` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `feedUrl` VARCHAR(191) NOT NULL,
    `kind` ENUM('RSS', 'HN') NOT NULL DEFAULT 'RSS',
    `enabled` BOOLEAN NOT NULL DEFAULT true,
    `lastFetchedAt` DATETIME(3) NULL,
    `lastStatus` VARCHAR(191) NULL,
    `lastError` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `NewsSource_feedUrl_key`(`feedUrl`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `NewsConfig` (
    `id` INTEGER NOT NULL DEFAULT 1,
    `includeKeywords` TEXT NOT NULL,
    `excludeKeywords` TEXT NOT NULL,
    `maxAgeDays` INTEGER NOT NULL DEFAULT 14,
    `retentionDays` INTEGER NOT NULL DEFAULT 60,
    `maxPerSourcePerRun` INTEGER NOT NULL DEFAULT 20,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `Post_sourceUrl_key` ON `Post`(`sourceUrl`);

-- CreateIndex
CREATE INDEX `Post_newsSourceId_idx` ON `Post`(`newsSourceId`);

-- AddForeignKey
ALTER TABLE `Post` ADD CONSTRAINT `Post_newsSourceId_fkey` FOREIGN KEY (`newsSourceId`) REFERENCES `NewsSource`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
