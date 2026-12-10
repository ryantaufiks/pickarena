-- CreateEnum
CREATE TYPE "CourtBlockKind" AS ENUM ('MAINTENANCE', 'COACHING', 'EVENT', 'PRIVATE', 'CLOSED');

-- AlterEnum
ALTER TYPE "PaymentProvider" ADD VALUE 'COUNTER';

-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_userId_fkey";

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "createdById" TEXT,
ADD COLUMN     "guestName" TEXT,
ADD COLUMN     "guestPhone" TEXT,
ALTER COLUMN "userId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "CourtBlock" (
    "id" TEXT NOT NULL,
    "courtId" TEXT NOT NULL,
    "startAt" TIMESTAMPTZ(3) NOT NULL,
    "endAt" TIMESTAMPTZ(3) NOT NULL,
    "kind" "CourtBlockKind" NOT NULL,
    "title" TEXT,
    "note" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CourtBlock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CourtBlock_courtId_startAt_idx" ON "CourtBlock"("courtId", "startAt");

-- AddForeignKey
ALTER TABLE "CourtBlock" ADD CONSTRAINT "CourtBlock_courtId_fkey" FOREIGN KEY ("courtId") REFERENCES "Court"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourtBlock" ADD CONSTRAINT "CourtBlock_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ─── Court time integrity ────────────────────────────────────────────────────
ALTER TABLE "CourtBlock" ADD CONSTRAINT court_block_valid_range CHECK ("endAt" > "startAt");
ALTER TABLE "CourtBlock"
  ADD CONSTRAINT court_block_no_overlap
  EXCLUDE USING gist ("courtId" WITH =, tstzrange("startAt", "endAt", '[)') WITH &&);

-- A booking may not overlap a block and a block may not overlap an active booking.
-- The per-court advisory lock serialises concurrent writers so neither check can race.
CREATE FUNCTION court_time_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('court:' || NEW."courtId"));
  IF TG_TABLE_NAME = 'Booking' THEN
    IF NEW.status IN ('PENDING', 'CONFIRMED') AND EXISTS (
      SELECT 1 FROM "CourtBlock" b
      WHERE b."courtId" = NEW."courtId"
        AND tstzrange(b."startAt", b."endAt", '[)') && tstzrange(NEW."startAt", NEW."endAt", '[)')
    ) THEN
      RAISE EXCEPTION 'court_blocked: court is blocked at this time' USING ERRCODE = '23P01';
    END IF;
  ELSIF EXISTS (
    SELECT 1 FROM "Booking" k
    WHERE k."courtId" = NEW."courtId"
      AND k.status IN ('PENDING', 'CONFIRMED')
      AND tstzrange(k."startAt", k."endAt", '[)') && tstzrange(NEW."startAt", NEW."endAt", '[)')
  ) THEN
    RAISE EXCEPTION 'court_has_bookings: active bookings overlap this block' USING ERRCODE = '23P01';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER booking_time_guard
  BEFORE INSERT OR UPDATE OF "courtId", "startAt", "endAt", status ON "Booking"
  FOR EACH ROW EXECUTE FUNCTION court_time_guard();
CREATE TRIGGER court_block_time_guard
  BEFORE INSERT OR UPDATE OF "courtId", "startAt", "endAt" ON "CourtBlock"
  FOR EACH ROW EXECUTE FUNCTION court_time_guard();
