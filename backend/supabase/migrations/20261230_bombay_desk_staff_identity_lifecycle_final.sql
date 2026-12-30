BEGIN;

-- ============================================================================
-- BOMBAY DESK — STAFF IDENTITY AND LIFECYCLE
--
-- Consolidates:
--   1. 20261227_staff_identity_lifecycle.sql
--   2. 20261227_staff_member_lifecycle_v2.sql
--   3. 20261228_generic_staff_login.sql
--
-- RULES:
--   * One non-owner staff member = one restaurant = one branch.
--   * Deactivation preserves the original branch assignment.
--   * Revocation disables access but preserves assignment/history.
--   * Reactivation restores access only to the original branch.
--   * Owners may manage multiple branches.
--   * Owner -> staff role changes are validated at transaction commit.
-- ============================================================================

-- ============================================================================
-- 0. PREFLIGHT
-- ============================================================================

DO $$
BEGIN
    -- A non-owner may belong to only one restaurant.
    IF EXISTS (
        SELECT 1
        FROM public.restaurant_members rm
        WHERE rm.role::TEXT <> 'owner'
        GROUP BY rm.user_id
        HAVING COUNT(DISTINCT rm.restaurant_id) > 1
    ) THEN
        RAISE EXCEPTION
            'Preflight failed: staff member belongs to multiple restaurants.';
    END IF;

    -- A non-owner must retain exactly one branch assignment globally,
    -- and that assignment must belong to their staff restaurant.
    IF EXISTS (
        SELECT 1
        FROM public.restaurant_members rm
        WHERE rm.role::TEXT <> 'owner'
        GROUP BY rm.user_id, rm.restaurant_id
        HAVING
            (
                SELECT COUNT(*)
                FROM public.branch_members bm
                WHERE bm.user_id = rm.user_id
            ) <> 1
            OR NOT EXISTS (
                SELECT 1
                FROM public.branch_members bm
                WHERE bm.user_id = rm.user_id
                  AND bm.restaurant_id = rm.restaurant_id
            )
    ) THEN
        RAISE EXCEPTION
            'Preflight failed: staff must have exactly one retained branch assignment in their restaurant.';
    END IF;

    -- Staff credentials must not span multiple restaurants.
    IF EXISTS (
        SELECT 1
        FROM public.staff_credentials sc
        INNER JOIN public.restaurant_members rm
            ON rm.user_id = sc.user_id
           AND rm.role::TEXT <> 'owner'
        GROUP BY sc.user_id
        HAVING
            COUNT(DISTINCT sc.restaurant_id) > 1
            OR BOOL_OR(sc.restaurant_id <> rm.restaurant_id)
    ) THEN
        RAISE EXCEPTION
            'Preflight failed: staff credentials do not match the staff restaurant.';
    END IF;

    -- Existing Staff IDs must retain the required format.
    IF EXISTS (
        SELECT 1
        FROM public.staff_identities si
        WHERE si.staff_id <> LOWER(si.staff_id)
           OR si.staff_id !~ '^[a-z0-9][a-z0-9._-]*@bombaydesk[.]com$'
    ) THEN
        RAISE EXCEPTION
            'Preflight failed: an existing Staff ID has an invalid format.';
    END IF;
END;
$$;


-- ============================================================================
-- 1. GLOBAL STAFF IDENTITY
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.staff_identities (
    user_id UUID PRIMARY KEY
        REFERENCES auth.users(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    staff_id TEXT NOT NULL UNIQUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.staff_identities'::regclass
          AND conname = 'staff_identities_staff_id_format_check'
    ) THEN
        ALTER TABLE public.staff_identities
        ADD CONSTRAINT staff_identities_staff_id_format_check
        CHECK (
            staff_id = LOWER(staff_id)
            AND staff_id ~ '^[a-z0-9][a-z0-9._-]*@bombaydesk[.]com$'
        );
    END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS staff_identities_staff_id_unique
    ON public.staff_identities (LOWER(staff_id));

ALTER TABLE public.staff_identities ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.staff_identities
    FROM PUBLIC, anon, authenticated;

GRANT ALL ON public.staff_identities TO service_role;


-- ============================================================================
-- 2. STAFF ID GENERATOR
-- ============================================================================

CREATE OR REPLACE FUNCTION public.generate_staff_id_v1(
    p_full_name TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_name TEXT;
    v_first_name TEXT;
    v_last_name TEXT;
    v_first_part TEXT;
    v_last_initial TEXT;
    v_base TEXT;
    v_candidate TEXT;
    v_suffix INTEGER := 0;
BEGIN
    v_name := TRIM(
        REGEXP_REPLACE(
            COALESCE(p_full_name, ''),
            '\s+',
            ' ',
            'g'
        )
    );

    IF v_name = '' THEN
        RAISE EXCEPTION 'Staff name is required';
    END IF;

    v_first_name := SPLIT_PART(v_name, ' ', 1);

    v_last_name := CASE
        WHEN POSITION(' ' IN v_name) > 0
        THEN REGEXP_REPLACE(v_name, '^.*\s+', '')
        ELSE ''
    END;

    v_first_part := REGEXP_REPLACE(
        LOWER(v_first_name),
        '[^a-z0-9]',
        '',
        'g'
    );

    v_last_initial := REGEXP_REPLACE(
        LOWER(LEFT(v_last_name, 1)),
        '[^a-z0-9]',
        '',
        'g'
    );

    IF v_first_part = '' THEN
        v_first_part := 'staff';
    END IF;

    v_base := LEFT(v_first_part, 48) || v_last_initial;

    -- Global lock prevents collisions between overlapping bases.
    PERFORM pg_catalog.pg_advisory_xact_lock(726194203::BIGINT);

    LOOP
        IF v_suffix = 0 THEN
            v_candidate := v_base || '@bombaydesk.com';
        ELSE
            v_candidate :=
                v_base || v_suffix::TEXT || '@bombaydesk.com';
        END IF;

        EXIT WHEN NOT EXISTS (
            SELECT 1
            FROM public.staff_identities si
            WHERE LOWER(si.staff_id) = LOWER(v_candidate)
        );

        v_suffix := v_suffix + 1;
    END LOOP;

    RETURN v_candidate;
END;
$$;

-- ============================================================================
-- 3. ENSURE STAFF IDENTITY
-- ============================================================================

CREATE OR REPLACE FUNCTION public.ensure_staff_identity_v1(
    p_user_id UUID
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_existing TEXT;
    v_full_name TEXT;
    v_staff_id TEXT;
BEGIN
    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'Staff user ID is required';
    END IF;

    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(p_user_id::TEXT, 20261227)
    );

    SELECT si.staff_id
    INTO v_existing
    FROM public.staff_identities si
    WHERE si.user_id = p_user_id;

    IF v_existing IS NOT NULL THEN
        RETURN v_existing;
    END IF;

    SELECT p.full_name
    INTO v_full_name
    FROM public.profiles p
    WHERE p.id = p_user_id;

    IF NOT FOUND
       OR v_full_name IS NULL
       OR BTRIM(v_full_name) = '' THEN
        RAISE EXCEPTION
            'Cannot generate Staff ID because profile name is missing.';
    END IF;

    v_staff_id := public.generate_staff_id_v1(v_full_name);

    INSERT INTO public.staff_identities (
        user_id,
        staff_id
    )
    VALUES (
        p_user_id,
        v_staff_id
    )
    ON CONFLICT (user_id) DO NOTHING;

    SELECT si.staff_id
    INTO v_existing
    FROM public.staff_identities si
    WHERE si.user_id = p_user_id;

    RETURN v_existing;
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_staff_identity_v1(UUID)
    FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.ensure_staff_identity_v1(UUID)
    TO service_role;


-- ============================================================================
-- 4. STAFF IDENTITY TRIGGER
-- Reuses the existing trigger name.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.assign_staff_identity_v1()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    PERFORM public.ensure_staff_identity_v1(NEW.user_id);
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_assign_staff_identity
    ON public.staff_credentials;

CREATE TRIGGER trg_assign_staff_identity
AFTER INSERT ON public.staff_credentials
FOR EACH ROW
EXECUTE FUNCTION public.assign_staff_identity_v1();

REVOKE ALL ON FUNCTION public.assign_staff_identity_v1()
    FROM PUBLIC, anon, authenticated;


-- ============================================================================
-- 5. BACKFILL EXISTING STAFF
-- ============================================================================

DO $$
DECLARE
    v_user_id UUID;
BEGIN
    FOR v_user_id IN
        SELECT DISTINCT sc.user_id
        FROM public.staff_credentials sc
        INNER JOIN public.profiles p
            ON p.id = sc.user_id
        LEFT JOIN public.staff_identities si
            ON si.user_id = sc.user_id
        WHERE si.user_id IS NULL
        ORDER BY sc.user_id
    LOOP
        PERFORM public.ensure_staff_identity_v1(v_user_id);
    END LOOP;
END;
$$;


-- ============================================================================
-- 6. STAFF SECURITY TOKENS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.staff_security_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL,
    branch_id UUID NOT NULL,
    user_id UUID NOT NULL,

    purpose TEXT NOT NULL,

    token_hash BYTEA NOT NULL,

    expires_at TIMESTAMPTZ NOT NULL,

    used_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,

    created_by UUID NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE RESTRICT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT staff_security_tokens_purpose_check
        CHECK (purpose IN ('activate_pin', 'reset_pin')),

    CONSTRAINT staff_security_tokens_hash_length_check
        CHECK (OCTET_LENGTH(token_hash) = 32),

    CONSTRAINT staff_security_tokens_expiry_check
        CHECK (expires_at > created_at),

    CONSTRAINT staff_security_tokens_terminal_state_check
        CHECK (NOT (
            used_at IS NOT NULL
            AND revoked_at IS NOT NULL
        )),

    CONSTRAINT staff_security_tokens_hash_unique
        UNIQUE (token_hash),

    CONSTRAINT staff_security_tokens_credential_fk
        FOREIGN KEY (restaurant_id, user_id)
        REFERENCES public.staff_credentials (restaurant_id, user_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT staff_security_tokens_branch_member_fk
        FOREIGN KEY (user_id, branch_id, restaurant_id)
        REFERENCES public.branch_members (user_id, branch_id, restaurant_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS staff_security_tokens_user_purpose_idx
    ON public.staff_security_tokens (
        restaurant_id,
        user_id,
        purpose,
        created_at DESC
    );

CREATE INDEX IF NOT EXISTS staff_security_tokens_expiry_idx
    ON public.staff_security_tokens (expires_at)
    WHERE used_at IS NULL
      AND revoked_at IS NULL;

-- Preserve V2 compatibility: restaurant-wide tokens may have no branch.
ALTER TABLE public.staff_security_tokens
    ALTER COLUMN branch_id DROP NOT NULL;

ALTER TABLE public.staff_security_tokens ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.staff_security_tokens
    FROM PUBLIC, anon, authenticated;

GRANT ALL ON public.staff_security_tokens TO service_role;


-- ============================================================================
-- 7. GENERIC STAFF LOGIN
-- Staff ID only. Role comes from the database.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_cashier_pin_login_v1(
    p_email TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_result JSONB;
BEGIN
    IF p_email IS NULL OR LENGTH(BTRIM(p_email)) = 0 THEN
        RETURN JSONB_BUILD_OBJECT('success', FALSE);
    END IF;

    SELECT JSONB_BUILD_OBJECT(
        'user_id', sc.user_id,
        'email', au.email,
        'staff_id', si.staff_id,
        'restaurant_id', sc.restaurant_id,
        'branch_id', bm.branch_id,
        'role', rm.role::TEXT,
        'pin_hash', sc.pin_hash,
        'pepper_version', sc.pepper_version,
        'locked_until', sc.locked_until
    )
    INTO v_result
    FROM public.staff_identities si

    INNER JOIN public.staff_credentials sc
        ON sc.user_id = si.user_id

    INNER JOIN auth.users au
        ON au.id = sc.user_id

    INNER JOIN public.restaurant_members rm
        ON rm.user_id = sc.user_id
       AND rm.restaurant_id = sc.restaurant_id
       AND rm.is_active = TRUE

    INNER JOIN public.branch_members bm
        ON bm.user_id = sc.user_id
       AND bm.restaurant_id = sc.restaurant_id
       AND bm.is_active = TRUE

    INNER JOIN public.branches b
        ON b.id = bm.branch_id
       AND b.restaurant_id = sc.restaurant_id
       AND b.is_active = TRUE

    WHERE LOWER(si.staff_id) = LOWER(BTRIM(p_email))
      AND sc.is_active = TRUE
      AND sc.pin_hash IS NOT NULL
      AND sc.pin_hash <> '!PENDING_PIN_SETUP!'
      AND rm.role::TEXT <> 'owner'

    ORDER BY bm.created_at ASC
    LIMIT 1;

    RETURN COALESCE(
        v_result,
        JSONB_BUILD_OBJECT('success', FALSE)
    );
END;
$$;

REVOKE ALL ON FUNCTION public.get_cashier_pin_login_v1(TEXT)
    FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_cashier_pin_login_v1(TEXT)
    TO service_role;


-- ============================================================================
-- 8. STAFF DIRECTORY
-- Preserves existing API return columns.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.list_staff_members_v1(
    p_actor_user_id UUID,
    p_restaurant_id UUID,
    p_branch_id UUID
)
RETURNS TABLE (
    user_id UUID,
    staff_id TEXT,
    full_name TEXT,
    phone TEXT,
    avatar_url TEXT,
    job_title TEXT,
    role TEXT,
    is_active BOOLEAN,
    pin_configured BOOLEAN,
    joined_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM public.restaurant_members rm
        WHERE rm.restaurant_id = p_restaurant_id
          AND rm.user_id = p_actor_user_id
          AND rm.role::TEXT = 'owner'
          AND rm.is_active = TRUE
    ) THEN
        RAISE EXCEPTION 'Not authorized to view staff'
            USING ERRCODE = '42501';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.branch_members bm
        WHERE bm.branch_id = p_branch_id
          AND bm.restaurant_id = p_restaurant_id
          AND bm.user_id = p_actor_user_id
          AND bm.is_active = TRUE
    ) THEN
        RAISE EXCEPTION 'Not authorized for this branch'
            USING ERRCODE = '42501';
    END IF;

    RETURN QUERY
    SELECT
        p.id,
        si.staff_id,
        p.full_name,
        p.phone,
        p.avatar_url,
        p.job_title,
        rm.role::TEXT,

        (
            rm.is_active
            AND bm.is_active
            AND b.is_active
        ),

        COALESCE(
            sc.is_active
            AND sc.pin_hash IS NOT NULL
            AND sc.pin_hash <> '!PENDING_PIN_SETUP!',
            FALSE
        ),

        bm.created_at

    FROM public.branch_members bm

    INNER JOIN public.restaurant_members rm
        ON rm.restaurant_id = bm.restaurant_id
       AND rm.user_id = bm.user_id

    INNER JOIN public.profiles p
        ON p.id = bm.user_id

    INNER JOIN public.staff_identities si
        ON si.user_id = bm.user_id

    INNER JOIN public.branches b
        ON b.id = bm.branch_id
       AND b.restaurant_id = bm.restaurant_id

    LEFT JOIN public.staff_credentials sc
        ON sc.restaurant_id = bm.restaurant_id
       AND sc.user_id = bm.user_id

    WHERE bm.restaurant_id = p_restaurant_id
      AND bm.branch_id = p_branch_id
      AND rm.role::TEXT <> 'owner'

    ORDER BY p.full_name ASC;
END;
$$;

-- ============================================================================
-- 9. DEACTIVATE STAFF
-- Deactivates the original branch assignment.
-- Does not delete membership, credentials, or identity.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.deactivate_staff_member_v1(
    p_actor_user_id UUID,
    p_restaurant_id UUID,
    p_branch_id UUID,
    p_target_user_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF p_actor_user_id IS NULL
       OR p_target_user_id IS NULL
       OR p_actor_user_id = p_target_user_id THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Invalid staff action.'
        );
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.restaurant_members rm
        WHERE rm.restaurant_id = p_restaurant_id
          AND rm.user_id = p_actor_user_id
          AND rm.role::TEXT = 'owner'
          AND rm.is_active = TRUE
    ) OR NOT EXISTS (
        SELECT 1
        FROM public.branch_members bm
        WHERE bm.restaurant_id = p_restaurant_id
          AND bm.branch_id = p_branch_id
          AND bm.user_id = p_actor_user_id
          AND bm.is_active = TRUE
    ) THEN
        RAISE EXCEPTION 'Not authorized for this branch'
            USING ERRCODE = '42501';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.restaurant_members rm
        INNER JOIN public.branch_members bm
            ON bm.restaurant_id = rm.restaurant_id
           AND bm.user_id = rm.user_id
        WHERE rm.restaurant_id = p_restaurant_id
          AND rm.user_id = p_target_user_id
          AND rm.role::TEXT <> 'owner'
          AND bm.branch_id = p_branch_id
    ) THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Staff member not found.'
        );
    END IF;

    UPDATE public.branch_members
    SET is_active = FALSE
    WHERE restaurant_id = p_restaurant_id
      AND branch_id = p_branch_id
      AND user_id = p_target_user_id;

    UPDATE public.staff_security_tokens
    SET revoked_at = CLOCK_TIMESTAMP()
    WHERE restaurant_id = p_restaurant_id
      AND branch_id = p_branch_id
      AND user_id = p_target_user_id
      AND used_at IS NULL
      AND revoked_at IS NULL;

    UPDATE public.staff_activation_codes
    SET revoked_at = CLOCK_TIMESTAMP()
    WHERE restaurant_id = p_restaurant_id
      AND branch_id = p_branch_id
      AND user_id = p_target_user_id
      AND used_at IS NULL
      AND revoked_at IS NULL;

    INSERT INTO public.staff_audit_logs (
        restaurant_id,
        branch_id,
        actor_user_id,
        target_user_id,
        action,
        metadata
    )
    VALUES (
        p_restaurant_id,
        p_branch_id,
        p_actor_user_id,
        p_target_user_id,
        'staff.deactivated',
        JSONB_BUILD_OBJECT('scope', 'branch')
    );

    RETURN JSONB_BUILD_OBJECT('success', TRUE);
END;
$$;


-- ============================================================================
-- 10. REACTIVATE STAFF
-- Only the existing branch assignment can be restored.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.reactivate_staff_member_v1(
    p_actor_user_id UUID,
    p_restaurant_id UUID,
    p_branch_id UUID,
    p_target_user_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF p_actor_user_id IS NULL
       OR p_target_user_id IS NULL
       OR p_actor_user_id = p_target_user_id THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Invalid staff action.'
        );
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.restaurant_members rm
        WHERE rm.restaurant_id = p_restaurant_id
          AND rm.user_id = p_actor_user_id
          AND rm.role::TEXT = 'owner'
          AND rm.is_active = TRUE
    ) OR NOT EXISTS (
        SELECT 1
        FROM public.branch_members bm
        WHERE bm.restaurant_id = p_restaurant_id
          AND bm.branch_id = p_branch_id
          AND bm.user_id = p_actor_user_id
          AND bm.is_active = TRUE
    ) THEN
        RAISE EXCEPTION 'Not authorized for this branch'
            USING ERRCODE = '42501';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.restaurant_members rm
        WHERE rm.restaurant_id = p_restaurant_id
          AND rm.user_id = p_target_user_id
          AND rm.role::TEXT <> 'owner'
          AND rm.is_active = TRUE
    ) THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Staff restaurant access is revoked or unavailable.'
        );
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.staff_credentials sc
        WHERE sc.restaurant_id = p_restaurant_id
          AND sc.user_id = p_target_user_id
          AND sc.is_active = TRUE
          AND sc.pin_hash IS NOT NULL
          AND sc.pin_hash <> '!PENDING_PIN_SETUP!'
    ) THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Staff PIN must be active before reactivation.'
        );
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.branch_members bm
        INNER JOIN public.branches b
            ON b.id = bm.branch_id
           AND b.restaurant_id = bm.restaurant_id
        WHERE bm.restaurant_id = p_restaurant_id
          AND bm.branch_id = p_branch_id
          AND bm.user_id = p_target_user_id
          AND b.is_active = TRUE
    ) THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Original branch assignment not found or inactive.'
        );
    END IF;

    UPDATE public.branch_members
    SET is_active = TRUE
    WHERE restaurant_id = p_restaurant_id
      AND branch_id = p_branch_id
      AND user_id = p_target_user_id;

    IF NOT FOUND THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Original branch assignment not found.'
        );
    END IF;

    INSERT INTO public.staff_audit_logs (
        restaurant_id,
        branch_id,
        actor_user_id,
        target_user_id,
        action,
        metadata
    )
    VALUES (
        p_restaurant_id,
        p_branch_id,
        p_actor_user_id,
        p_target_user_id,
        'staff.reactivated',
        JSONB_BUILD_OBJECT('scope', 'branch')
    );

    RETURN JSONB_BUILD_OBJECT('success', TRUE);
END;
$$;


-- ============================================================================
-- 11. FULL RESTAURANT-LEVEL REVOCATION
-- Preserves all assignment/history rows.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.revoke_staff_member_v1(
    p_actor_user_id UUID,
    p_restaurant_id UUID,
    p_target_user_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF p_actor_user_id IS NULL
       OR p_target_user_id IS NULL
       OR p_actor_user_id = p_target_user_id THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Invalid staff action.'
        );
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.restaurant_members rm
        WHERE rm.restaurant_id = p_restaurant_id
          AND rm.user_id = p_actor_user_id
          AND rm.role::TEXT = 'owner'
          AND rm.is_active = TRUE
    ) THEN
        RAISE EXCEPTION 'Not authorized to manage restaurant staff'
            USING ERRCODE = '42501';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.restaurant_members rm
        WHERE rm.restaurant_id = p_restaurant_id
          AND rm.user_id = p_target_user_id
          AND rm.role::TEXT <> 'owner'
    ) THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Staff member not found.'
        );
    END IF;

    UPDATE public.branch_members
    SET is_active = FALSE
    WHERE restaurant_id = p_restaurant_id
      AND user_id = p_target_user_id;

    UPDATE public.restaurant_members
    SET is_active = FALSE
    WHERE restaurant_id = p_restaurant_id
      AND user_id = p_target_user_id
      AND role::TEXT <> 'owner';

    UPDATE public.staff_credentials
    SET is_active = FALSE,
        updated_at = CLOCK_TIMESTAMP()
    WHERE restaurant_id = p_restaurant_id
      AND user_id = p_target_user_id;

    UPDATE public.staff_security_tokens
    SET revoked_at = CLOCK_TIMESTAMP()
    WHERE restaurant_id = p_restaurant_id
      AND user_id = p_target_user_id
      AND used_at IS NULL
      AND revoked_at IS NULL;

    UPDATE public.staff_activation_codes
    SET revoked_at = CLOCK_TIMESTAMP()
    WHERE restaurant_id = p_restaurant_id
      AND user_id = p_target_user_id
      AND used_at IS NULL
      AND revoked_at IS NULL;

    INSERT INTO public.staff_audit_logs (
        restaurant_id,
        branch_id,
        actor_user_id,
        target_user_id,
        action,
        metadata
    )
    VALUES (
        p_restaurant_id,
        NULL,
        p_actor_user_id,
        p_target_user_id,
        'staff.revoked',
        JSONB_BUILD_OBJECT('scope', 'restaurant')
    );

    RETURN JSONB_BUILD_OBJECT('success', TRUE);
END;
$$;


-- ============================================================================
-- 12. ISSUE STAFF PIN RESET TOKEN
-- ============================================================================

CREATE OR REPLACE FUNCTION public.issue_staff_security_token_v1(
    p_actor_user_id UUID,
    p_restaurant_id UUID,
    p_branch_id UUID,
    p_target_user_id UUID,
    p_purpose TEXT,
    p_token_hash BYTEA,
    p_expires_at TIMESTAMPTZ
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_token_id UUID;
BEGIN
    IF p_purpose IS DISTINCT FROM 'reset_pin'
       OR p_token_hash IS NULL
       OR OCTET_LENGTH(p_token_hash) <> 32
       OR p_expires_at IS NULL
       OR p_expires_at <= CLOCK_TIMESTAMP()
       OR p_expires_at > CLOCK_TIMESTAMP() + INTERVAL '24 hours' THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Invalid security token details.'
        );
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.restaurant_members rm
        WHERE rm.restaurant_id = p_restaurant_id
          AND rm.user_id = p_actor_user_id
          AND rm.role::TEXT = 'owner'
          AND rm.is_active = TRUE
    ) OR NOT EXISTS (
        SELECT 1
        FROM public.branch_members bm
        INNER JOIN public.branches b
            ON b.id = bm.branch_id
           AND b.restaurant_id = bm.restaurant_id
        WHERE bm.restaurant_id = p_restaurant_id
          AND bm.branch_id = p_branch_id
          AND bm.user_id = p_actor_user_id
          AND bm.is_active = TRUE
          AND b.is_active = TRUE
    ) THEN
        RAISE EXCEPTION 'Not authorized for this branch'
            USING ERRCODE = '42501';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.restaurant_members rm
        INNER JOIN public.branch_members bm
            ON bm.restaurant_id = rm.restaurant_id
           AND bm.user_id = rm.user_id
        INNER JOIN public.branches b
            ON b.id = bm.branch_id
           AND b.restaurant_id = bm.restaurant_id
        INNER JOIN public.staff_credentials sc
            ON sc.restaurant_id = rm.restaurant_id
           AND sc.user_id = rm.user_id
        WHERE rm.restaurant_id = p_restaurant_id
          AND rm.user_id = p_target_user_id
          AND rm.role::TEXT <> 'owner'
          AND rm.is_active = TRUE
          AND bm.branch_id = p_branch_id
          AND bm.is_active = TRUE
          AND b.is_active = TRUE
          AND sc.is_active = TRUE
          AND sc.pin_hash <> '!PENDING_PIN_SETUP!'
    ) THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Active staff member not found.'
        );
    END IF;

    UPDATE public.staff_security_tokens
    SET revoked_at = CLOCK_TIMESTAMP()
    WHERE restaurant_id = p_restaurant_id
      AND user_id = p_target_user_id
      AND purpose = 'reset_pin'
      AND used_at IS NULL
      AND revoked_at IS NULL;

    INSERT INTO public.staff_security_tokens (
        restaurant_id,
        branch_id,
        user_id,
        purpose,
        token_hash,
        expires_at,
        created_by
    )
    VALUES (
        p_restaurant_id,
        p_branch_id,
        p_target_user_id,
        'reset_pin',
        p_token_hash,
        p_expires_at,
        p_actor_user_id
    )
    RETURNING id INTO v_token_id;

    INSERT INTO public.staff_audit_logs (
        restaurant_id,
        branch_id,
        actor_user_id,
        target_user_id,
        action,
        metadata
    )
    VALUES (
        p_restaurant_id,
        p_branch_id,
        p_actor_user_id,
        p_target_user_id,
        'staff.pin_reset_issued',
        JSONB_BUILD_OBJECT('token_id', v_token_id)
    );

    RETURN JSONB_BUILD_OBJECT(
        'success', TRUE,
        'token_id', v_token_id,
        'expires_at', p_expires_at
    );
END;
$$;


-- ============================================================================
-- 13. REDEEM STAFF PIN RESET TOKEN
-- ============================================================================

CREATE OR REPLACE FUNCTION public.redeem_staff_pin_reset_v1(
    p_token_hash BYTEA,
    p_pin_hash TEXT,
    p_pepper_version SMALLINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_token public.staff_security_tokens%ROWTYPE;
BEGIN
    IF p_token_hash IS NULL
       OR OCTET_LENGTH(p_token_hash) <> 32
       OR p_pin_hash IS NULL
       OR LENGTH(p_pin_hash) < 20
       OR LENGTH(p_pin_hash) > 255
       OR LEFT(p_pin_hash, 10) <> '$argon2id$'
       OR p_pepper_version IS NULL
       OR p_pepper_version <= 0 THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Invalid PIN reset request.'
        );
    END IF;

    SELECT *
    INTO v_token
    FROM public.staff_security_tokens
    WHERE token_hash = p_token_hash
      AND purpose = 'reset_pin'
      AND used_at IS NULL
      AND revoked_at IS NULL
      AND expires_at > CLOCK_TIMESTAMP()
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Reset link is invalid or expired.'
        );
    END IF;

    PERFORM 1
    FROM public.staff_credentials sc
    WHERE sc.restaurant_id = v_token.restaurant_id
      AND sc.user_id = v_token.user_id
      AND sc.is_active = TRUE
    FOR UPDATE;

    IF NOT FOUND
       OR NOT EXISTS (
            SELECT 1
            FROM public.restaurant_members rm
            WHERE rm.restaurant_id = v_token.restaurant_id
              AND rm.user_id = v_token.user_id
              AND rm.role::TEXT <> 'owner'
              AND rm.is_active = TRUE
       )
       OR NOT EXISTS (
            SELECT 1
            FROM public.branch_members bm
            INNER JOIN public.branches b
                ON b.id = bm.branch_id
               AND b.restaurant_id = bm.restaurant_id
            WHERE bm.restaurant_id = v_token.restaurant_id
              AND bm.branch_id = v_token.branch_id
              AND bm.user_id = v_token.user_id
              AND bm.is_active = TRUE
              AND b.is_active = TRUE
       ) THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Staff account is no longer active.'
        );
    END IF;

    UPDATE public.staff_credentials
    SET pin_hash = p_pin_hash,
        pepper_version = p_pepper_version,
        failed_attempts = 0,
        locked_until = NULL,
        pin_updated_at = CLOCK_TIMESTAMP(),
        updated_at = CLOCK_TIMESTAMP()
    WHERE restaurant_id = v_token.restaurant_id
      AND user_id = v_token.user_id;

    UPDATE public.staff_security_tokens
    SET used_at = CLOCK_TIMESTAMP()
    WHERE id = v_token.id;

    INSERT INTO public.staff_audit_logs (
        restaurant_id,
        branch_id,
        actor_user_id,
        target_user_id,
        action,
        metadata
    )
    VALUES (
        v_token.restaurant_id,
        v_token.branch_id,
        v_token.created_by,
        v_token.user_id,
        'staff.pin_reset_completed',
        JSONB_BUILD_OBJECT('token_id', v_token.id)
    );

    RETURN JSONB_BUILD_OBJECT('success', TRUE);
END;
$$;


-- ============================================================================
-- 14. REGENERATE STAFF ACTIVATION CODE
-- ============================================================================

CREATE OR REPLACE FUNCTION public.regenerate_staff_activation_code_v1(
    p_actor_user_id UUID,
    p_restaurant_id UUID,
    p_branch_id UUID,
    p_target_user_id UUID,
    p_activation_code_hash BYTEA,
    p_expires_at TIMESTAMPTZ
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_code_id UUID;
BEGIN
    IF p_activation_code_hash IS NULL
       OR OCTET_LENGTH(p_activation_code_hash) <> 32
       OR p_expires_at IS NULL
       OR p_expires_at < CLOCK_TIMESTAMP() + INTERVAL '5 minutes'
       OR p_expires_at > CLOCK_TIMESTAMP() + INTERVAL '24 hours' THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Invalid activation code details.'
        );
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.restaurant_members rm
        WHERE rm.restaurant_id = p_restaurant_id
          AND rm.user_id = p_actor_user_id
          AND rm.role::TEXT = 'owner'
          AND rm.is_active = TRUE
    ) OR NOT EXISTS (
        SELECT 1
        FROM public.branch_members bm
        INNER JOIN public.branches b
            ON b.id = bm.branch_id
           AND b.restaurant_id = bm.restaurant_id
        WHERE bm.restaurant_id = p_restaurant_id
          AND bm.branch_id = p_branch_id
          AND bm.user_id = p_actor_user_id
          AND bm.is_active = TRUE
          AND b.is_active = TRUE
    ) THEN
        RAISE EXCEPTION 'Not authorized for this branch'
            USING ERRCODE = '42501';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.restaurant_members rm
        INNER JOIN public.branch_members bm
            ON bm.restaurant_id = rm.restaurant_id
           AND bm.user_id = rm.user_id
        INNER JOIN public.branches b
            ON b.id = bm.branch_id
           AND b.restaurant_id = bm.restaurant_id
        INNER JOIN public.staff_credentials sc
            ON sc.restaurant_id = rm.restaurant_id
           AND sc.user_id = rm.user_id
        WHERE rm.restaurant_id = p_restaurant_id
          AND rm.user_id = p_target_user_id
          AND rm.role::TEXT <> 'owner'
          AND rm.is_active = TRUE
          AND bm.branch_id = p_branch_id
          AND bm.is_active = TRUE
          AND b.is_active = TRUE
          AND sc.is_active = FALSE
          AND sc.pin_hash = '!PENDING_PIN_SETUP!'
    ) THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Staff member is not awaiting PIN activation.'
        );
    END IF;

    UPDATE public.staff_activation_codes
    SET revoked_at = CLOCK_TIMESTAMP()
    WHERE restaurant_id = p_restaurant_id
      AND branch_id = p_branch_id
      AND user_id = p_target_user_id
      AND used_at IS NULL
      AND revoked_at IS NULL;

    INSERT INTO public.staff_activation_codes (
        restaurant_id,
        branch_id,
        user_id,
        code_hash,
        expires_at,
        created_by
    )
    VALUES (
        p_restaurant_id,
        p_branch_id,
        p_target_user_id,
        p_activation_code_hash,
        p_expires_at,
        p_actor_user_id
    )
    RETURNING id INTO v_code_id;

    INSERT INTO public.staff_audit_logs (
        restaurant_id,
        branch_id,
        actor_user_id,
        target_user_id,
        action,
        metadata
    )
    VALUES (
        p_restaurant_id,
        p_branch_id,
        p_actor_user_id,
        p_target_user_id,
        'staff.activation_code_regenerated',
        JSONB_BUILD_OBJECT('activation_code_id', v_code_id)
    );

    RETURN JSONB_BUILD_OBJECT(
        'success', TRUE,
        'activation_code_id', v_code_id,
        'expires_at', p_expires_at
    );
END;
$$;


-- ============================================================================
-- 15. SERIALIZE STAFF ASSIGNMENT CHANGES
-- ============================================================================

CREATE OR REPLACE FUNCTION public.lock_staff_assignment_user_v1(
    p_user_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF p_user_id IS NOT NULL THEN
        PERFORM pg_catalog.pg_advisory_xact_lock(
            pg_catalog.hashtextextended(p_user_id::TEXT, 726194203)
        );
    END IF;
END;
$$;


-- ============================================================================
-- 16. STAFF ASSIGNMENT GUARD
-- ============================================================================

CREATE OR REPLACE FUNCTION public.staff_assignment_guard_v1()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_old_role TEXT;
    v_new_role TEXT;
BEGIN
    -- Serialize all assignment changes for the affected user(s).
    IF TG_OP = 'UPDATE'
       AND OLD.user_id IS DISTINCT FROM NEW.user_id THEN

        IF OLD.user_id::TEXT < NEW.user_id::TEXT THEN
            PERFORM public.lock_staff_assignment_user_v1(OLD.user_id);
            PERFORM public.lock_staff_assignment_user_v1(NEW.user_id);
        ELSE
            PERFORM public.lock_staff_assignment_user_v1(NEW.user_id);
            PERFORM public.lock_staff_assignment_user_v1(OLD.user_id);
        END IF;

    ELSIF TG_OP = 'DELETE' THEN
        PERFORM public.lock_staff_assignment_user_v1(OLD.user_id);
    ELSE
        PERFORM public.lock_staff_assignment_user_v1(NEW.user_id);
    END IF;

    --------------------------------------------------------------------------
    -- RESTAURANT MEMBERS
    --------------------------------------------------------------------------

    IF TG_TABLE_NAME = 'restaurant_members' THEN

        IF TG_OP = 'DELETE' THEN
            IF OLD.role::TEXT <> 'owner' THEN
                RAISE EXCEPTION
                    'Staff membership cannot be deleted. Revoke access instead.';
            END IF;

            RETURN OLD;
        END IF;

        IF TG_OP = 'UPDATE'
           AND (
               OLD.user_id IS DISTINCT FROM NEW.user_id
               OR OLD.restaurant_id IS DISTINCT FROM NEW.restaurant_id
           )
           AND (
               OLD.role::TEXT <> 'owner'
               OR NEW.role::TEXT <> 'owner'
           ) THEN
            RAISE EXCEPTION
                'A staff member cannot be moved to another restaurant.';
        END IF;

        RETURN NEW;
    END IF;

    --------------------------------------------------------------------------
    -- BRANCH MEMBERS
    --------------------------------------------------------------------------

    IF TG_TABLE_NAME = 'branch_members' THEN

        IF TG_OP <> 'INSERT' THEN
            SELECT rm.role::TEXT
            INTO v_old_role
            FROM public.restaurant_members rm
            WHERE rm.user_id = OLD.user_id
              AND rm.restaurant_id = OLD.restaurant_id;
        END IF;

        IF TG_OP <> 'DELETE' THEN
            SELECT rm.role::TEXT
            INTO v_new_role
            FROM public.restaurant_members rm
            WHERE rm.user_id = NEW.user_id
              AND rm.restaurant_id = NEW.restaurant_id;
        END IF;

        -- Never permit an orphaned branch assignment.
        IF TG_OP <> 'DELETE' AND v_new_role IS NULL THEN
            RAISE EXCEPTION
                'Branch assignment requires an existing restaurant membership.';
        END IF;

        IF TG_OP = 'DELETE' THEN
            IF COALESCE(v_old_role, '') <> 'owner' THEN
                RAISE EXCEPTION
                    'Staff branch assignment cannot be deleted. Deactivate it instead.';
            END IF;

            RETURN OLD;
        END IF;

        -- Non-owner assignments cannot be moved or transferred.
        IF TG_OP = 'UPDATE'
           AND (
               OLD.user_id IS DISTINCT FROM NEW.user_id
               OR OLD.restaurant_id IS DISTINCT FROM NEW.restaurant_id
               OR OLD.branch_id IS DISTINCT FROM NEW.branch_id
           )
           AND (
               COALESCE(v_old_role, '') <> 'owner'
               OR COALESCE(v_new_role, '') <> 'owner'
           ) THEN
            RAISE EXCEPTION
                'A staff member cannot be moved to another branch.';
        END IF;

        -- A new non-owner branch assignment cannot be added if the user
        -- already has any retained branch assignment.
        IF TG_OP = 'INSERT'
           AND v_new_role <> 'owner'
           AND EXISTS (
                SELECT 1
                FROM public.branch_members bm
                WHERE bm.user_id = NEW.user_id
           ) THEN
            RAISE EXCEPTION
                'A staff member can have only one retained branch assignment.';
        END IF;

        RETURN NEW;
    END IF;

    RETURN NEW;
END;
$$;


-- ============================================================================
-- 17. STAFF CREDENTIAL GUARD
-- ============================================================================

CREATE OR REPLACE FUNCTION public.staff_credentials_guard_v1()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        PERFORM public.lock_staff_assignment_user_v1(OLD.user_id);

        RAISE EXCEPTION
            'Staff credentials cannot be deleted. Revoke access instead.';
    END IF;

    IF TG_OP = 'UPDATE' THEN
        PERFORM public.lock_staff_assignment_user_v1(OLD.user_id);
        PERFORM public.lock_staff_assignment_user_v1(NEW.user_id);

        IF OLD.user_id IS DISTINCT FROM NEW.user_id
           OR OLD.restaurant_id IS DISTINCT FROM NEW.restaurant_id THEN
            RAISE EXCEPTION
                'Staff credentials cannot be moved to another user or restaurant.';
        END IF;

        RETURN NEW;
    END IF;

    PERFORM public.lock_staff_assignment_user_v1(NEW.user_id);

    RETURN NEW;
END;
$$;

-- ============================================================================
-- 18. DEFERRED FINAL-STATE VALIDATOR
-- ============================================================================

CREATE OR REPLACE FUNCTION public.validate_staff_assignment_v1()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID;
    v_user_ids UUID[];
    v_restaurant_count INTEGER;
    v_branch_count INTEGER;
    v_staff_restaurant UUID;
BEGIN
    IF TG_OP = 'INSERT' THEN
        v_user_ids := ARRAY[NEW.user_id];

    ELSIF TG_OP = 'DELETE' THEN
        v_user_ids := ARRAY[OLD.user_id];

    ELSE
        v_user_ids := ARRAY[OLD.user_id, NEW.user_id];
    END IF;

    FOR v_user_id IN
        SELECT DISTINCT x.user_id
        FROM UNNEST(v_user_ids) AS x(user_id)
        WHERE x.user_id IS NOT NULL
        ORDER BY x.user_id
    LOOP
        PERFORM public.lock_staff_assignment_user_v1(v_user_id);

        SELECT COUNT(DISTINCT rm.restaurant_id)
        INTO v_restaurant_count
        FROM public.restaurant_members rm
        WHERE rm.user_id = v_user_id
          AND rm.role::TEXT <> 'owner';

        IF v_restaurant_count = 0 THEN
            CONTINUE;
        END IF;

        IF v_restaurant_count > 1 THEN
            RAISE EXCEPTION
                'A staff member can belong to only one restaurant.';
        END IF;

        SELECT rm.restaurant_id
        INTO v_staff_restaurant
        FROM public.restaurant_members rm
        WHERE rm.user_id = v_user_id
          AND rm.role::TEXT <> 'owner'
        LIMIT 1;

        SELECT COUNT(*)
        INTO v_branch_count
        FROM public.branch_members bm
        WHERE bm.user_id = v_user_id;

        IF v_branch_count <> 1 THEN
            RAISE EXCEPTION
                'A staff member must have exactly one retained branch assignment.';
        END IF;

        IF NOT EXISTS (
            SELECT 1
            FROM public.branch_members bm
            WHERE bm.user_id = v_user_id
              AND bm.restaurant_id = v_staff_restaurant
        ) THEN
            RAISE EXCEPTION
                'Staff branch assignment must belong to the assigned restaurant.';
        END IF;

        IF EXISTS (
            SELECT 1
            FROM public.staff_credentials sc
            WHERE sc.user_id = v_user_id
              AND sc.restaurant_id <> v_staff_restaurant
        ) THEN
            RAISE EXCEPTION
                'Staff credentials must belong to the assigned restaurant.';
        END IF;
    END LOOP;

    RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.prevent_owner_membership_orphan_v1()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF OLD.role::TEXT = 'owner'
       AND EXISTS (
           SELECT 1
           FROM public.branch_members bm
           WHERE bm.user_id = OLD.user_id
             AND bm.restaurant_id = OLD.restaurant_id
       )
    THEN
        RAISE EXCEPTION
            'Remove the owner branch assignments before deleting the owner restaurant membership.';
    END IF;

    RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS prevent_owner_membership_orphan
    ON public.restaurant_members;

CREATE TRIGGER prevent_owner_membership_orphan
BEFORE DELETE ON public.restaurant_members
FOR EACH ROW
EXECUTE FUNCTION public.prevent_owner_membership_orphan_v1();

-- ============================================================================
-- 19. INSTALL ASSIGNMENT TRIGGERS
-- ============================================================================

DROP TRIGGER IF EXISTS enforce_single_staff_restaurant
    ON public.restaurant_members;

DROP TRIGGER IF EXISTS enforce_single_staff_branch
    ON public.branch_members;

DROP TRIGGER IF EXISTS staff_assignment_guard_restaurant_members
    ON public.restaurant_members;

DROP TRIGGER IF EXISTS staff_assignment_guard_branch_members
    ON public.branch_members;

DROP TRIGGER IF EXISTS staff_credentials_assignment_guard
    ON public.staff_credentials;

DROP TRIGGER IF EXISTS staff_assignment_validate_restaurant_members
    ON public.restaurant_members;

DROP TRIGGER IF EXISTS staff_assignment_validate_branch_members
    ON public.branch_members;

DROP TRIGGER IF EXISTS staff_assignment_validate_staff_credentials
    ON public.staff_credentials;


CREATE TRIGGER staff_assignment_guard_restaurant_members
BEFORE INSERT OR UPDATE OR DELETE
ON public.restaurant_members
FOR EACH ROW
EXECUTE FUNCTION public.staff_assignment_guard_v1();


CREATE TRIGGER staff_assignment_guard_branch_members
BEFORE INSERT OR UPDATE OR DELETE
ON public.branch_members
FOR EACH ROW
EXECUTE FUNCTION public.staff_assignment_guard_v1();


CREATE TRIGGER staff_credentials_assignment_guard
BEFORE INSERT OR UPDATE OR DELETE
ON public.staff_credentials
FOR EACH ROW
EXECUTE FUNCTION public.staff_credentials_guard_v1();


CREATE CONSTRAINT TRIGGER staff_assignment_validate_restaurant_members
AFTER INSERT OR UPDATE OR DELETE
ON public.restaurant_members
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION public.validate_staff_assignment_v1();


CREATE CONSTRAINT TRIGGER staff_assignment_validate_branch_members
AFTER INSERT OR UPDATE OR DELETE
ON public.branch_members
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION public.validate_staff_assignment_v1();


CREATE CONSTRAINT TRIGGER staff_assignment_validate_staff_credentials
AFTER INSERT OR UPDATE OR DELETE
ON public.staff_credentials
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION public.validate_staff_assignment_v1();


-- ============================================================================
-- 20. FUNCTION PERMISSIONS
-- ============================================================================

REVOKE ALL ON FUNCTION public.deactivate_staff_member_v1(
    UUID, UUID, UUID, UUID
) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.reactivate_staff_member_v1(
    UUID, UUID, UUID, UUID
) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.revoke_staff_member_v1(
    UUID, UUID, UUID
) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.issue_staff_security_token_v1(
    UUID, UUID, UUID, UUID, TEXT, BYTEA, TIMESTAMPTZ
) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.redeem_staff_pin_reset_v1(
    BYTEA, TEXT, SMALLINT
) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.regenerate_staff_activation_code_v1(
    UUID, UUID, UUID, UUID, BYTEA, TIMESTAMPTZ
) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.lock_staff_assignment_user_v1(UUID)
    FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.prevent_owner_membership_orphan_v1()
    FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION public.deactivate_staff_member_v1(
    UUID, UUID, UUID, UUID
) TO service_role;

GRANT EXECUTE ON FUNCTION public.reactivate_staff_member_v1(
    UUID, UUID, UUID, UUID
) TO service_role;

GRANT EXECUTE ON FUNCTION public.revoke_staff_member_v1(
    UUID, UUID, UUID
) TO service_role;

GRANT EXECUTE ON FUNCTION public.issue_staff_security_token_v1(
    UUID, UUID, UUID, UUID, TEXT, BYTEA, TIMESTAMPTZ
) TO service_role;

GRANT EXECUTE ON FUNCTION public.redeem_staff_pin_reset_v1(
    BYTEA, TEXT, SMALLINT
) TO service_role;

GRANT EXECUTE ON FUNCTION public.regenerate_staff_activation_code_v1(
    UUID, UUID, UUID, UUID, BYTEA, TIMESTAMPTZ
) TO service_role;


-- ============================================================================
-- EXISTING FUNCTIONS RETAINED
--
-- register_cashier_v1
-- activate_cashier_pin_v1
--
-- These are not replaced by this migration.
-- The existing staff identity trigger continues to assign Staff IDs.
-- ============================================================================

COMMIT;