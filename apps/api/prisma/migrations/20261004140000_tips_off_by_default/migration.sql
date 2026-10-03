-- Tips are hidden for now; turn them off for everyone and by default
ALTER TABLE "users" ALTER COLUMN "showTips" SET DEFAULT false;
UPDATE "users" SET "showTips" = false;
