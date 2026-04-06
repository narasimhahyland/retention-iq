-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'admin',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "retention_policies" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "retention_years" INTEGER NOT NULL,
    "legal_hold_required" BOOLEAN NOT NULL DEFAULT false,
    "applicable_types" TEXT[],
    "archive_rule" TEXT NOT NULL,
    "delete_rule" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "retention_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "records" (
    "id" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "file_type" TEXT NOT NULL,
    "record_type" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "sensitivity" TEXT NOT NULL DEFAULT 'Internal',
    "policy_id" TEXT,
    "created_date" TIMESTAMP(3) NOT NULL,
    "last_accessed" TIMESTAMP(3) NOT NULL,
    "expiry_date" TIMESTAMP(3),
    "legal_hold" BOOLEAN NOT NULL DEFAULT false,
    "legal_hold_reason" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "risk_level" TEXT NOT NULL DEFAULT 'Low',
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "source_system" TEXT NOT NULL DEFAULT 'ECM',
    "region" TEXT NOT NULL DEFAULT 'US',
    "file_size" TEXT NOT NULL DEFAULT '0 KB',
    "language" TEXT NOT NULL DEFAULT 'English',
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_recommendations" (
    "id" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "suggested_action" TEXT NOT NULL,
    "confidence_score" INTEGER NOT NULL,
    "risk_score" INTEGER NOT NULL,
    "risk_level" TEXT NOT NULL,
    "explanation" JSONB NOT NULL,
    "policy_mismatches" JSONB,
    "reviewed" BOOLEAN NOT NULL DEFAULT false,
    "reviewed_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "performed_by" TEXT NOT NULL,
    "previous_state" TEXT,
    "new_state" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "legal_holds" (
    "id" TEXT NOT NULL,
    "hold_name" TEXT NOT NULL,
    "matter_description" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3),
    "affected_record_ids" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "legal_holds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "compliance_stats" (
    "id" TEXT NOT NULL,
    "total_records" INTEGER NOT NULL,
    "compliance_score" INTEGER NOT NULL,
    "high_risk_count" INTEGER NOT NULL,
    "legal_hold_count" INTEGER NOT NULL,
    "archive_candidates" INTEGER NOT NULL,
    "delete_candidates" INTEGER NOT NULL,
    "low_risk_count" INTEGER NOT NULL,
    "medium_risk_count" INTEGER NOT NULL,
    "critical_risk_count" INTEGER NOT NULL,
    "policy_mismatch_count" INTEGER NOT NULL,
    "missing_metadata_count" INTEGER NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "compliance_stats_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "records_record_id_key" ON "records"("record_id");

-- AddForeignKey
ALTER TABLE "records" ADD CONSTRAINT "records_policy_id_fkey" FOREIGN KEY ("policy_id") REFERENCES "retention_policies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_recommendations" ADD CONSTRAINT "ai_recommendations_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "records"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "records"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
