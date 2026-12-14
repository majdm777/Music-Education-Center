-- The price book treats a name as unique per type regardless of case, so
-- "Piano" and "piano" cannot both be music subjects. The service checks first
-- to return a friendly 409, but two racing requests can both pass that check.
-- This expression index makes the rule hold in the database. The existing
-- case-sensitive @@unique([name, type]) stays for exact duplicates.
CREATE UNIQUE INDEX "Subject_name_type_ci_key" ON "Subject" (lower("name"), "type");
