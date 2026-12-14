-- Grade names are unique regardless of case, so "Grade 3" and "grade 3"
-- cannot both exist. The service checks first to return a friendly 409, but two
-- racing requests can both pass that check. This expression index makes the
-- rule hold in the database. The existing case-sensitive unique index on
-- ("name") stays for exact duplicates.
CREATE UNIQUE INDEX "GradeLevel_name_ci_key" ON "GradeLevel" (lower("name"));
