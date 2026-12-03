CREATE TABLE IF NOT EXISTS "Users" (
  "Id" uuid PRIMARY KEY,
  "Name" varchar(200) NOT NULL,
  "Email" varchar(255) NOT NULL UNIQUE,
  "PasswordHash" text NOT NULL,
  "Role" integer NOT NULL,
  "CreatedAt" timestamptz NOT NULL,
  "UpdatedAt" timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS "Requests" (
  "Id" uuid PRIMARY KEY,
  "Title" varchar(200) NOT NULL,
  "Description" varchar(5000) NOT NULL,
  "Category" integer NOT NULL,
  "Status" integer NOT NULL,
  "Version" bigint NOT NULL DEFAULT 0,
  "CreatedByUserId" uuid NOT NULL REFERENCES "Users"("Id") ON DELETE RESTRICT,
  "AssignedReviewerId" uuid NULL REFERENCES "Users"("Id") ON DELETE RESTRICT,
  "SubmittedAt" timestamptz NULL,
  "ReviewedAt" timestamptz NULL,
  "CancelledAt" timestamptz NULL,
  "RejectionReason" text NULL,
  "CreatedAt" timestamptz NOT NULL,
  "UpdatedAt" timestamptz NOT NULL
);

ALTER TABLE "Requests" ADD COLUMN IF NOT EXISTS "Version" bigint NOT NULL DEFAULT 0;
ALTER TABLE "Requests" ADD COLUMN IF NOT EXISTS "CancelledAt" timestamptz NULL;
ALTER TABLE "Requests" ADD COLUMN IF NOT EXISTS "RejectionReason" text NULL;

CREATE TABLE IF NOT EXISTS "RequestComments" (
  "Id" uuid PRIMARY KEY,
  "RequestId" uuid NOT NULL REFERENCES "Requests"("Id") ON DELETE CASCADE,
  "UserId" uuid NOT NULL REFERENCES "Users"("Id") ON DELETE RESTRICT,
  "Body" varchar(2000) NOT NULL,
  "CreatedAt" timestamptz NOT NULL,
  "UpdatedAt" timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS "AuditLogs" (
  "Id" uuid PRIMARY KEY,
  "RequestId" uuid NOT NULL REFERENCES "Requests"("Id") ON DELETE CASCADE,
  "UserId" uuid NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
  "Action" varchar(100) NOT NULL,
  "Description" varchar(4000) NOT NULL DEFAULT '',
  "Metadata" varchar(2000) NULL,
  "CreatedAt" timestamptz NOT NULL,
  "UpdatedAt" timestamptz NOT NULL
);

ALTER TABLE "AuditLogs" ADD COLUMN IF NOT EXISTS "Description" varchar(4000) NOT NULL DEFAULT '';
ALTER TABLE "AuditLogs" ADD COLUMN IF NOT EXISTS "Metadata" varchar(2000) NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "IX_Users_Email" ON "Users" ("Email");
CREATE INDEX IF NOT EXISTS "IX_Requests_AssignedReviewerId_Status_SubmittedAt" ON "Requests" ("AssignedReviewerId", "Status", "SubmittedAt");
CREATE INDEX IF NOT EXISTS "IX_Requests_CreatedByUserId_UpdatedAt" ON "Requests" ("CreatedByUserId", "UpdatedAt");
CREATE INDEX IF NOT EXISTS "IX_RequestComments_RequestId" ON "RequestComments" ("RequestId");
CREATE INDEX IF NOT EXISTS "IX_AuditLogs_RequestId" ON "AuditLogs" ("RequestId");
