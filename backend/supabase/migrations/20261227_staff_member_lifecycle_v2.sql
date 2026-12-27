
BEGIN;

-- ============================================================
-- BOMBAY DESK — STAFF LIFECYCLE V2
-- Additive migration. No hard deletes.
-- ============================================================

-- 1. Secure, one-time PIN reset tokens.
-- Safe to run whether the table already exists or not.

CREATE TABLE IF NOT EXISTS public.staff_security_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL,
    branch_id UUID,
    user_id UUID NOT NULL,
    purpose TEXT NOT NULL
        CHECK (purpose IN ('activate_pin', 'reset_pin')),
    token_hash BYTEA NOT NULL
        CHECK (OCTET_LENGTH(token_hash) = 32),
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    created_by UUID NOT NULL
        REFERENCES public.profiles(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT staff_security_tokens_hash_unique UNIQUE (token_hash),
    CONSTRAINT staff_security_tokens_credential_fk
        FOREIGN KEY (restaurant_id, user_id)
        REFERENCES public.staff_credentials (restaurant_id, user_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT staff_security_tokens_branch_member_fk
        FOREIGN KEY (user_id, branch_id, restaurant_id)
        REFERENCES public.branch_members (user_id, branch_id, restaurant_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS staff_security_tokens_user_purpose_idx
ON public.staff_security_tokens
    (restaurant_id, user_id, purpose, created_at DESC);

CREATE INDEX IF NOT EXISTS staff_security_tokens_expiry_idx
ON public.staff_security_tokens (expires_at)
WHERE used_at IS NULL AND revoked_at IS NULL;

ALTER TABLE public.staff_security_tokens ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.staff_security_tokens
FROM PUBLIC, anon, authenticated;

GRANT ALL ON public.staff_security_tokens TO service_role;


-- ============================================================
-- 2. REACTIVATE STAFF IN ONE BRANCH
-- Does not reactivate restaurant-wide revoked memberships.
-- ============================================================

CREATE OR REPLACE FUNCTION public.reactivate_staff_member_v1(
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
DECLARE
    v_role TEXT;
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
        FROM public.restaurant_members
        WHERE restaurant_id = p_restaurant_id
          AND user_id = p_actor_user_id
          AND role::TEXT = 'owner'
          AND is_active = TRUE
    ) OR NOT EXISTS (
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

    SELECT role::TEXT
    INTO v_role
    FROM public.restaurant_members
    WHERE restaurant_id = p_restaurant_id
      AND user_id = p_target_user_id
      AND is_active = TRUE;

    IF NOT FOUND OR v_role = 'owner' THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Staff member not found or restaurant access is revoked.'
        );
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.staff_credentials
        WHERE restaurant_id = p_restaurant_id
          AND user_id = p_target_user_id
          AND is_active = TRUE
          AND pin_hash <> '!PENDING_PIN_SETUP!'
    ) THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Staff PIN must be active before reactivation.'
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
            'message', 'Existing branch membership not found.'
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


-- ============================================================
-- 3. ISSUE A STAFF SECURITY TOKEN
-- Used for reset PIN. Only an active owner can issue it.
-- The API supplies only a SHA-256 hash, never the raw token.
-- ============================================================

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
SET search_path = pg_catalog, public
AS $$
DECLARE
    v_token_id UUID;
BEGIN
    IF p_purpose <> 'reset_pin'
       OR p_token_hash IS NULL
       OR OCTET_LENGTH(p_token_hash) <> 32
       OR p_expires_at <= CLOCK_TIMESTAMP()
       OR p_expires_at > CLOCK_TIMESTAMP() + INTERVAL '24 hours' THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Invalid security token details.'
        );
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.restaurant_members
        WHERE restaurant_id = p_restaurant_id
          AND user_id = p_actor_user_id
          AND role::TEXT = 'owner'
          AND is_active = TRUE
    ) OR NOT EXISTS (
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
        INNER JOIN public.staff_credentials sc
            ON sc.restaurant_id = rm.restaurant_id
            AND sc.user_id = rm.user_id
        WHERE rm.restaurant_id = p_restaurant_id
          AND rm.user_id = p_target_user_id
          AND rm.role::TEXT <> 'owner'
          AND rm.is_active = TRUE
          AND bm.branch_id = p_branch_id
          AND bm.is_active = TRUE
          AND sc.is_active = TRUE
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
      AND purpose = p_purpose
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
        p_purpose,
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


-- ============================================================
-- 4. REDEEM A PIN RESET TOKEN
-- Public endpoint calls this using the token hash and Argon2id
-- PIN hash. Token can only be used once.
-- ============================================================

CREATE OR REPLACE FUNCTION public.redeem_staff_pin_reset_v1(
    p_token_hash BYTEA,
    p_pin_hash TEXT,
    p_pepper_version SMALLINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    v_token public.staff_security_tokens%ROWTYPE;
BEGIN
    IF p_token_hash IS NULL
       OR OCTET_LENGTH(p_token_hash) <> 32
       OR p_pin_hash IS NULL
       OR LENGTH(p_pin_hash) < 20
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
    FROM public.staff_credentials
    WHERE restaurant_id = v_token.restaurant_id
      AND user_id = v_token.user_id
      AND is_active = TRUE
    FOR UPDATE;

    IF NOT FOUND
       OR NOT EXISTS (
            SELECT 1
            FROM public.restaurant_members
            WHERE restaurant_id = v_token.restaurant_id
              AND user_id = v_token.user_id
              AND is_active = TRUE
       )
       OR (
            v_token.branch_id IS NOT NULL
            AND NOT EXISTS (
                SELECT 1
                FROM public.branch_members
                WHERE restaurant_id = v_token.restaurant_id
                  AND branch_id = v_token.branch_id
                  AND user_id = v_token.user_id
                  AND is_active = TRUE
            )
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
        NULL,
        v_token.user_id,
        'staff.pin_reset_completed',
        JSONB_BUILD_OBJECT('token_id', v_token.id)
    );

    RETURN JSONB_BUILD_OBJECT('success', TRUE);
END;
$$;


-- ============================================================
-- 5. REGENERATE INITIAL ACTIVATION CODE
-- Only for staff who have not activated their PIN yet.
-- ============================================================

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
SET search_path = pg_catalog, public
AS $$
DECLARE
    v_code_id UUID;
BEGIN
    IF p_activation_code_hash IS NULL
       OR OCTET_LENGTH(p_activation_code_hash) <> 32
       OR p_expires_at <= CLOCK_TIMESTAMP()
       OR p_expires_at > CLOCK_TIMESTAMP() + INTERVAL '24 hours' THEN
        RETURN JSONB_BUILD_OBJECT(
            'success', FALSE,
            'message', 'Invalid activation code details.'
        );
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.restaurant_members
        WHERE restaurant_id = p_restaurant_id
          AND user_id = p_actor_user_id
          AND role::TEXT = 'owner'
          AND is_active = TRUE
    ) OR NOT EXISTS (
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
        INNER JOIN public.staff_credentials sc
            ON sc.restaurant_id = rm.restaurant_id
            AND sc.user_id = rm.user_id
        WHERE rm.restaurant_id = p_restaurant_id
          AND rm.user_id = p_target_user_id
          AND rm.role::TEXT <> 'owner'
          AND rm.is_active = TRUE
          AND bm.branch_id = p_branch_id
          AND bm.is_active = TRUE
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


-- ============================================================
-- 6. SERVICE ROLE ONLY
-- ============================================================

REVOKE ALL ON FUNCTION public.reactivate_staff_member_v1(
    UUID, UUID, UUID, UUID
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

GRANT EXECUTE ON FUNCTION public.reactivate_staff_member_v1(
    UUID, UUID, UUID, UUID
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

COMMIT;
