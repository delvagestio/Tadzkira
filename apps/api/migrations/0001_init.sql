-- Tadzkira Phase 2 Initial PostgreSQL Schema
-- Governance Rules:
-- 1. Zero public user accounts; only admin_accounts + admin_sessions exist.
-- 2. reference_sources uses ON DELETE RESTRICT so verified citations cannot be deleted while in use.
-- 3. tqn_amaliah_contents and sunnah_prayer_guides enforce authority_code = 'PP_SURYALAYA'.

CREATE TABLE IF NOT EXISTS admin_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    display_name TEXT NOT NULL DEFAULT 'Pengelola Tadzkira',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id UUID NOT NULL REFERENCES admin_accounts(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    ip_address TEXT NOT NULL DEFAULT '',
    user_agent TEXT NOT NULL DEFAULT '',
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin_id ON admin_sessions(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at ON admin_sessions(expires_at);

CREATE TABLE IF NOT EXISTS reference_sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    authority_code TEXT NOT NULL CHECK (authority_code IN ('PP_SURYALAYA', 'KEMENAG_RI', 'OFFICIAL_VERIFIED')),
    title TEXT NOT NULL,
    author_or_mursyid TEXT NOT NULL,
    citation_details TEXT NOT NULL,
    verification_note TEXT NOT NULL DEFAULT '',
    is_verified BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reference_sources_authority ON reference_sources(authority_code);

CREATE TABLE IF NOT EXISTS quran_surahs (
    id INTEGER PRIMARY KEY CHECK (id BETWEEN 1 AND 114),
    name_arabic TEXT NOT NULL,
    name_latin TEXT NOT NULL,
    name_translation_id TEXT NOT NULL,
    revelation_place TEXT NOT NULL CHECK (revelation_place IN ('Makkiyah', 'Madaniyah')),
    total_ayahs INTEGER NOT NULL CHECK (total_ayahs > 0)
);

CREATE TABLE IF NOT EXISTS quran_ayahs (
    id INTEGER PRIMARY KEY,
    surah_id INTEGER NOT NULL REFERENCES quran_surahs(id) ON DELETE CASCADE,
    ayah_number INTEGER NOT NULL CHECK (ayah_number > 0),
    text_arabic TEXT NOT NULL,
    text_arabic_plain TEXT NOT NULL,
    tajweed_spans JSONB NOT NULL DEFAULT '[]'::jsonb,
    transliteration_id TEXT NOT NULL DEFAULT '',
    translation_id TEXT NOT NULL,
    audio_url TEXT,
    UNIQUE (surah_id, ayah_number)
);

CREATE INDEX IF NOT EXISTS idx_quran_ayahs_surah ON quran_ayahs(surah_id, ayah_number);
CREATE INDEX IF NOT EXISTS idx_quran_ayahs_translation_fts ON quran_ayahs USING GIN (to_tsvector('indonesian', translation_id));

CREATE TABLE IF NOT EXISTS daily_duas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_source_id UUID NOT NULL REFERENCES reference_sources(id) ON DELETE RESTRICT,
    category TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 1,
    title TEXT NOT NULL,
    text_arabic TEXT NOT NULL,
    transliteration_id TEXT NOT NULL DEFAULT '',
    translation_id TEXT NOT NULL,
    benefit_note TEXT,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_daily_duas_status_cat ON daily_duas(status, category, sort_order);

CREATE TABLE IF NOT EXISTS tqn_amaliah_categories (
    id TEXT PRIMARY KEY CHECK (id IN ('DAILY', 'WEEKLY', 'MONTHLY')),
    name TEXT NOT NULL,
    schedule_cycle TEXT NOT NULL CHECK (schedule_cycle IN ('daily', 'weekly', 'monthly')),
    sort_order INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tqn_amaliah_contents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id TEXT NOT NULL REFERENCES tqn_amaliah_categories(id) ON DELETE RESTRICT,
    reference_source_id UUID NOT NULL REFERENCES reference_sources(id) ON DELETE RESTRICT,
    step_order INTEGER NOT NULL CHECK (step_order > 0),
    title TEXT NOT NULL,
    text_arabic TEXT NOT NULL,
    transliteration_id TEXT NOT NULL DEFAULT '',
    translation_id TEXT NOT NULL,
    default_repeat_count INTEGER NOT NULL DEFAULT 1 CHECK (default_repeat_count > 0),
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tqn_contents_cat_status ON tqn_amaliah_contents(category_id, status, step_order);

CREATE TABLE IF NOT EXISTS maulid_guides (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_source_id UUID NOT NULL REFERENCES reference_sources(id) ON DELETE RESTRICT,
    book_name TEXT NOT NULL,
    section_order INTEGER NOT NULL CHECK (section_order > 0),
    title TEXT NOT NULL,
    text_arabic TEXT NOT NULL,
    transliteration_id TEXT NOT NULL DEFAULT '',
    translation_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_maulid_guides_status_order ON maulid_guides(status, section_order);

CREATE TABLE IF NOT EXISTS sunnah_prayer_guides (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_source_id UUID NOT NULL REFERENCES reference_sources(id) ON DELETE RESTRICT,
    sort_order INTEGER NOT NULL DEFAULT 1,
    prayer_name TEXT NOT NULL,
    rakaat_count INTEGER NOT NULL CHECK (rakaat_count > 0),
    recommended_time TEXT NOT NULL,
    niat_arabic TEXT NOT NULL,
    niat_latin TEXT NOT NULL DEFAULT '',
    niat_translation_id TEXT NOT NULL,
    procedure_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sunnah_guides_status_order ON sunnah_prayer_guides(status, sort_order);

CREATE TABLE IF NOT EXISTS content_revisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id UUID NOT NULL REFERENCES admin_accounts(id) ON DELETE RESTRICT,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('reference_source', 'tqn', 'maulid', 'sunnah', 'dua')),
    entity_id UUID NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('create', 'update', 'publish', 'archive')),
    summary TEXT NOT NULL,
    snapshot_before JSONB,
    snapshot_after JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_content_revisions_entity ON content_revisions(entity_type, entity_id, created_at DESC);

-- Absolute PP Suryalaya Authority Enforcement Trigger
CREATE OR REPLACE FUNCTION enforce_pp_suryalaya_source()
RETURNS TRIGGER AS $$
DECLARE
    v_code TEXT;
BEGIN
    SELECT authority_code INTO v_code
    FROM reference_sources
    WHERE id = NEW.reference_source_id;

    IF v_code IS NULL OR v_code <> 'PP_SURYALAYA' THEN
        RAISE EXCEPTION 'Content requires an official PP_SURYALAYA reference source';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_tqn_pp_suryalaya ON tqn_amaliah_contents;
CREATE TRIGGER trg_tqn_pp_suryalaya
BEFORE INSERT OR UPDATE ON tqn_amaliah_contents
FOR EACH ROW EXECUTE FUNCTION enforce_pp_suryalaya_source();

DROP TRIGGER IF EXISTS trg_sunnah_pp_suryalaya ON sunnah_prayer_guides;
CREATE TRIGGER trg_sunnah_pp_suryalaya
BEFORE INSERT OR UPDATE ON sunnah_prayer_guides
FOR EACH ROW EXECUTE FUNCTION enforce_pp_suryalaya_source();

-- Idempotent seed for fixed TQN Amaliah cycle categories
INSERT INTO tqn_amaliah_categories (id, name, schedule_cycle, sort_order)
VALUES
    ('DAILY', 'Dzikir Harian', 'daily', 1),
    ('WEEKLY', 'Dzikir Khataman', 'weekly', 2),
    ('MONTHLY', 'Manaqib Tuan Syekh Abdul Qadir Jailani', 'monthly', 3)
ON CONFLICT (id) DO NOTHING;
