
BEGIN;

-- ============================================================
-- 1. GLOBAL STAFF IDENTITY
-- One Staff ID per Auth user, regardless of restaurant/branch.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.staff_identities (
    user_id UUID PRIMARY KEY
        REFERENCES auth.users(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    staff_id TEXT NOT NULL UNIQUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT staff_identities_staff_id_format_check
        CHECK (
            staff_id = LOWER(staff_id)
            AND staff_id ~ '^[a-z0-9][a-z0-9._-]*@bombaydesk[.]com$'
        )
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

CREATE INDEX IF NOT EXISTS staff_identities_staff_id_lookup_idx
    ON public.staff_identities (LOWER(staff_id));

ALTER TABLE public.staff_identities ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.staff_identities
    FROM PUBLIC, anon, authenticated;

GRANT ALL ON public.staff_identities TO service_role;


-- ============================================================
-- 2. STAFF ID GENERATOR
-- John Doe -> johnd@bombaydesk.com
-- Duplicate -> johnd1@bombaydesk.com, johnd2@...
-- ============================================================

CREATE OR REPLACE FUNCTION public.generate_staff_id_v1(
    p_full_name TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    v_parts TEXT[];
    v_first TEXT;
    v_last TEXT;
    v_base TEXT;
    v_candidate TEXT;
    v_suffix INTEGER := 0;
BEGIN
    IF p_full_name IS NULL OR LENGTH(TRIM(p_full_name)) = 0 THEN
        RAISE EXCEPTION 'Staff name is required';
    END IF;

    v_parts := REGEXP_SPLIT_TO_ARRAY(TRIM(p_full_name), '\s+');

    v_first := REGEXP_REPLACE(
        LOWER(COALESCE(v_parts[1], '')),
        '[^a-z0-9]',
        '',
        'g'
    );

    IF CARDINALITY(v_parts) > 1 THEN
        v_last := REGEXP_REPLACE(
            LOWER(v_parts[CARDINALITY(v_parts)]),
            '[^a-z0-9]',
            '',
            'g'
        );
    ELSE
        v_last := 'x';
    END IF;

    IF v_first = '' THEN
        v_first := 'staff';
    END IF;

    v_base := LEFT(v_first, 40)
        || LEFT(COALESCE(NULLIF(v_last, ''), 'x'), 1);

    v_base := LEFT(v_base, 48);

    -- Serialize all allocations to prevent suffix collisions.
    PERFORM PG_ADVISORY_XACT_LOCK(726194203::BIGINT);

    LOOP
        IF v_suffix = 0 THEN
            v_candidate := v_base || '@bombaydesk.com';
        ELSE
            v_candidate := v_base
                || v_suffix::TEXT
                || '@bombaydesk.com';
        END IF;

        EXIT WHEN NOT EXISTS (
            SELECT 1
            FROM public.staff_identities
            WHERE staff_id = v_candidate
        );

        v_suffix := v_suffix + 1;
    END LOOP;

    RETURN v_candidate;
END;
$$;

REVOKE ALL ON FUNCTION public.generate_staff_id_v1(TEXT)
    FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.generate_staff_id_v1(TEXT)
    TO service_role;


-- ============================================================
-- 3. ENSURE STAFF IDENTITY
-- ============================================================

CREATE OR REPLACE FUNCTION public.ensure_staff_identity_v1(
    p_user_id UUID
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    v_existing TEXT;
    v_full_name TEXT;
    v_staff_id TEXT;
BEGIN
    SELECT staff_id
    INTO v_existing
    FROM public.staff_identities
    WHERE user_id = p_user_id;

    IF v_existing IS NOT NULL THEN
        RETURN v_existing;
    END IF;

    SELECT full_name
    INTO v_full_name
    FROM public.profiles
    WHERE id = p_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Staff profile not found';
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

    SELECT staff_id
    INTO v_existing
    FROM public.staff_identities
    WHERE user_id = p_user_id;

    RETURN v_existing;
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_staff_identity_v1(UUID)
    FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.ensure_staff_identity_v1(UUID)
    TO service_role;


-- ============================================================
-- 4. AUTOMATIC IDENTITY CREATION
-- Existing registration inserts credentials after profile.
-- This trigger assigns the Staff ID in the same transaction.
-- ============================================================

CREATE OR REPLACE FUNCTION public.staff_credentials_assign_identity_trg_v1()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
    PERFORM public.ensure_staff_identity_v1(NEW.user_id);
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS staff_credentials_assign_identity
    ON public.staff_credentials;

CREATE TRIGGER staff_credentials_assign_identity
AFTER INSERT ON public.staff_credentials
FOR EACH ROW
EXECUTE FUNCTION public.staff_credentials_assign_identity_trg_v1();


-- ============================================================
-- 5. BACKFILL EXISTING STAFF
-- Does not modify Auth emails, PINs, or activation codes.
-- ============================================================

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


-- ============================================================
-- 6. STAFF SECURITY TOKENS
-- PIN reset tokens are stored as SHA-256 hashes.
-- Existing staff_activation_codes remain untouched.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.staff_security_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    restaurant_id UUID NOT NULL,
    branch_id UUID,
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
        CHECK (NOT (used_at IS NOT NULL AND revoked_at IS NOT NULL)),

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
    WHERE used_at IS NULL AND revoked_at IS NULL;

ALTER TABLE public.staff_security_tokens ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.staff_security_tokens
    FROM PUBLIC, anon, authenticated;

GRANT ALL ON public.staff_security_tokens TO service_role;


-- ============================================================
-- 7. STAFF ID LOGIN LOOKUP
-- Accepts Staff ID and legacy Auth email during transition.
-- Returns private Auth email for Supabase session creation.
--
-- NOTE:
-- Currently selects the oldest active branch when a staff
-- member belongs to multiple active branches.
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_cashier_pin_login_v1(
    p_email TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    v_result JSONB;
BEGIN
    IF p_email IS NULL OR LENGTH(TRIM(p_email)) = 0 THEN
        RETURN JSONB_BUILD_OBJECT('success', false);
    END IF;

    SELECT JSONB_BUILD_OBJECT(
        'user_id', sc.user_id,
        'email', au.email,
        'staff_id', si.staff_id,
        'restaurant_id', sc.restaurant_id,
        'branch_id', bm.branch_id,
        'pin_hash', sc.pin_hash,
        'pepper_version', sc.pepper_version,
        'locked_until', sc.locked_until
    )
    INTO v_result
    FROM public.staff_credentials sc

    INNER JOIN auth.users au
        ON au.id = sc.user_id

    INNER JOIN public.staff_identities si
        ON si.user_id = sc.user_id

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

    WHERE (
        LOWER(si.staff_id) = LOWER(TRIM(p_email))
        OR LOWER(au.email) = LOWER(TRIM(p_email))
    )
    AND sc.is_active = TRUE
    AND sc.pin_hash <> '!PENDING_PIN_SETUP!'

    ORDER BY bm.created_at ASC
    LIMIT 1;

    RETURN COALESCE(
        v_result,
        JSONB_BUILD_OBJECT('success', false)
    );
END;
$$;

REVOKE ALL ON FUNCTION public.get_cashier_pin_login_v1(TEXT)
    FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_cashier_pin_login_v1(TEXT)
    TO service_role;


-- ============================================================
-- 8. STAFF DIRECTORY
-- Preserve existing API contract: staff_id, not email.
-- Pending PIN setup must never be displayed as active.
-- ============================================================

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
SET search_path = pg_catalog, public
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
            AND COALESCE(
                sc.is_active
                AND sc.pin_hash <> '!PENDING_PIN_SETUP!',
                FALSE
            )
        ),

        COALESCE(
            sc.is_active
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

    LEFT JOIN public.staff_credentials sc
        ON sc.restaurant_id = bm.restaurant_id
        AND sc.user_id = bm.user_id

    WHERE bm.restaurant_id = p_restaurant_id
      AND bm.branch_id = p_branch_id
      AND rm.role::TEXT <> 'owner'

    ORDER BY p.full_name ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.list_staff_members_v1(
    UUID, UUID, UUID
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.list_staff_members_v1(
    UUID, UUID, UUID
) TO service_role;


-- ============================================================
-- 9. BRANCH-SCOPED DEACTIVATION
-- Does not delete staff or historical records.
-- Revokes pending security and activation tokens.
-- ============================================================

CREATE OR REPLACE FUNCTION public.deactivate_staff_member_v1(
    p_actor_user_id UUID,
    p_restaurant_id UUID,
    p_branch_id UUID,
    p_target_user_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
    IF p_actor_user_id IS NULL
       OR p_target_user_id IS NULL
       OR p_actor_user_id = p_target_user_id THEN

        RETURN JSONB_BUILD_OBJECT(
            'success', false,
            'message', 'Invalid staff action.'
        );
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.restaurant_members
        WHERE restaurant_id = p_restaurant_id
          AND user_id = p_actor_user_id
          AND role::TEXT = 'owner'
          AND is_active = TRUE
    )
    OR NOT EXISTS (
        SELECT 1
        FROM public.branch_members
        WHERE restaurant_id = p_restaurant_id
          AND branch_id = p_branch_id
          AND user_id = p_actor_user_id
          AND is_active = TRUE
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
            'success', false,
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


-- ============================================================
-- 10. FULL RESTAURANT-LEVEL REVOCATION
-- Disable access without deleting historical records.
-- ============================================================

CREATE OR REPLACE FUNCTION public.revoke_staff_member_v1(
    p_actor_user_id UUID,
    p_restaurant_id UUID,
    p_target_user_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
    IF p_actor_user_id IS NULL
       OR p_target_user_id IS NULL
       OR p_actor_user_id = p_target_user_id THEN

        RETURN JSONB_BUILD_OBJECT(
            'success', false,
            'message', 'Invalid staff action.'
        );
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.restaurant_members
        WHERE restaurant_id = p_restaurant_id
          AND user_id = p_actor_user_id
          AND role::TEXT = 'owner'
          AND is_active = TRUE
    ) THEN
        RAISE EXCEPTION 'Not authorized to manage restaurant staff'
            USING ERRCODE = '42501';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.restaurant_members
        WHERE restaurant_id = p_restaurant_id
          AND user_id = p_target_user_id
          AND role::TEXT <> 'owner'
    ) THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', false,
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


-- ============================================================
-- 11. RPC PERMISSIONS
-- Service role only. Backend must authorize the actual actor.
-- ============================================================

REVOKE ALL ON FUNCTION public.deactivate_staff_member_v1(
    UUID, UUID, UUID, UUID
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.deactivate_staff_member_v1(
    UUID, UUID, UUID, UUID
) TO service_role;

REVOKE ALL ON FUNCTION public.revoke_staff_member_v1(
    UUID, UUID, UUID
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.revoke_staff_member_v1(
    UUID, UUID, UUID
) TO service_role;

COMMIT;


-- ============================================================
-- 12. ONE RESTAURANT + ONE BRANCH PER STAFF MEMBER
-- Owners may manage multiple branches.
-- Staff assignments remain reserved after deactivation.
-- ============================================================

CREATE OR REPLACE FUNCTION public.enforce_single_staff_assignment_v1()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    v_is_owner BOOLEAN := FALSE;
BEGIN
    -- Serialize all assignment changes for this user.
    PERFORM pg_advisory_xact_lock(
        hashtextextended(NEW.user_id::TEXT, 0)
    );

    IF TG_TABLE_NAME = 'restaurant_members' THEN

        -- Owners are allowed to manage multiple branches.
        IF NEW.role::TEXT = 'owner' THEN
            RETURN NEW;
        END IF;

        -- Reject another non-owner restaurant membership.
        IF EXISTS (
            SELECT 1
            FROM public.restaurant_members rm
            WHERE rm.user_id = NEW.user_id
              AND rm.restaurant_id <> NEW.restaurant_id
              AND rm.role::TEXT <> 'owner'
        ) THEN
            RAISE EXCEPTION
                'Staff member already belongs to another restaurant';
        END IF;

        -- Reject another non-owner branch assignment.
        IF EXISTS (
            SELECT 1
            FROM public.branch_members bm
            INNER JOIN public.restaurant_members rm
                ON rm.user_id = bm.user_id
                AND rm.restaurant_id = bm.restaurant_id
            WHERE bm.user_id = NEW.user_id
              AND rm.role::TEXT <> 'owner'
              AND (
                  bm.restaurant_id <> NEW.restaurant_id
                  OR bm.branch_id NOT IN (
                      SELECT branch_id
                      FROM public.branch_members
                      WHERE user_id = NEW.user_id
                        AND restaurant_id = NEW.restaurant_id
                  )
              )
        ) THEN
            RAISE EXCEPTION
                'Staff member already has another branch assignment';
        END IF;

    ELSIF TG_TABLE_NAME = 'branch_members' THEN

        SELECT COALESCE(
            (
                SELECT rm.role::TEXT = 'owner'
                FROM public.restaurant_members rm
                WHERE rm.user_id = NEW.user_id
                  AND rm.restaurant_id = NEW.restaurant_id
            ),
            FALSE
        )
        INTO v_is_owner;

        IF v_is_owner THEN
            RETURN NEW;
        END IF;

        -- Reject another non-owner restaurant membership.
        IF EXISTS (
            SELECT 1
            FROM public.restaurant_members rm
            WHERE rm.user_id = NEW.user_id
              AND rm.restaurant_id <> NEW.restaurant_id
              AND rm.role::TEXT <> 'owner'
        ) THEN
            RAISE EXCEPTION
                'Staff member already belongs to another restaurant';
        END IF;

        -- Reject every different branch assignment,
        -- including inactive historical memberships.
        IF EXISTS (
            SELECT 1
            FROM public.branch_members bm
            INNER JOIN public.restaurant_members rm
                ON rm.user_id = bm.user_id
                AND rm.restaurant_id = bm.restaurant_id
            WHERE bm.user_id = NEW.user_id
              AND rm.role::TEXT <> 'owner'
              AND (
                  bm.restaurant_id <> NEW.restaurant_id
                  OR bm.branch_id <> NEW.branch_id
              )
        ) THEN
            RAISE EXCEPTION
                'Staff member is already assigned to another branch';
        END IF;

    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_single_staff_restaurant
    ON public.restaurant_members;

CREATE TRIGGER enforce_single_staff_restaurant
BEFORE INSERT OR UPDATE OF user_id, restaurant_id, role
ON public.restaurant_members
FOR EACH ROW
EXECUTE FUNCTION public.enforce_single_staff_assignment_v1();

DROP TRIGGER IF EXISTS enforce_single_staff_branch
    ON public.branch_members;

CREATE TRIGGER enforce_single_staff_branch
BEFORE INSERT OR UPDATE OF user_id, restaurant_id, branch_id
ON public.branch_members
FOR EACH ROW
EXECUTE FUNCTION public.enforce_single_staff_assignment_v1();

REVOKE ALL ON FUNCTION public.enforce_single_staff_assignment_v1()
    FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.enforce_single_staff_assignment_v1()
    TO service_role;
