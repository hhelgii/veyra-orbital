-- One reservation per email address and per phone number.
--
-- Bring existing rows to the form the API now stores (email trimmed and
-- lowercased; phone with separators removed and a leading 00 turned into +),
-- so the unique indexes compare like with like. If two existing rows then
-- share a value, index creation fails and the whole migration rolls back.
UPDATE "reservations" SET "email" = lower(btrim("email"));
UPDATE "reservations" SET "phone" = regexp_replace(regexp_replace("phone", '[^0-9+]', '', 'g'), '^00', '+');

-- DropIndex
DROP INDEX "reservations_email_idx";

-- CreateIndex
CREATE UNIQUE INDEX "reservations_email_key" ON "reservations"("email");

-- CreateIndex
CREATE UNIQUE INDEX "reservations_phone_key" ON "reservations"("phone");
