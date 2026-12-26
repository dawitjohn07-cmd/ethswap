-- EthSwap PostgreSQL Check Constraints & Partial Unique Indexes
-- Apply alongside initial Prisma migration (Section 12.1 of EthSwap Production Web Development Guide)

ALTER TABLE "Listing"
  ADD CONSTRAINT "listing_estimated_value_non_negative"
  CHECK ("estimatedValueMinor" IS NULL OR "estimatedValueMinor" >= 0);

ALTER TABLE "Proposal"
  ADD CONSTRAINT "proposal_cash_amount_non_negative"
  CHECK ("cashAmountMinor" >= 0);

ALTER TABLE "Proposal"
  ADD CONSTRAINT "proposal_cash_payer_consistency"
  CHECK (
    ("cashAmountMinor" = 0 AND "cashPayer" = 'NONE')
    OR ("cashAmountMinor" > 0 AND "cashPayer" IN ('PROPOSER', 'RECIPIENT'))
  );

ALTER TABLE "Proposal"
  ADD CONSTRAINT "proposal_distinct_listings"
  CHECK ("offeredListingId" <> "requestedListingId");

ALTER TABLE "Proposal"
  ADD CONSTRAINT "proposal_distinct_participants"
  CHECK ("proposerId" <> "recipientId");

-- Prevent duplicate PENDING proposals for the same ordered listing pair
CREATE UNIQUE INDEX IF NOT EXISTS "proposal_unique_pending_ordered_pair"
  ON "Proposal" ("offeredListingId", "requestedListingId")
  WHERE "status" = 'PENDING';

-- Prevent a listing from being reserved in two ACTIVE exchanges concurrently
CREATE UNIQUE INDEX IF NOT EXISTS "exchange_unique_active_offered_listing"
  ON "Exchange" ("offeredListingId")
  WHERE "status" = 'ACTIVE';

CREATE UNIQUE INDEX IF NOT EXISTS "exchange_unique_active_requested_listing"
  ON "Exchange" ("requestedListingId")
  WHERE "status" = 'ACTIVE';
