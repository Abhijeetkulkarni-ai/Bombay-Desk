
BEGIN;

-- Bombay Desk: globally unique name-based Staff IDs.
-- Existing Staff IDs are never modified.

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
    v_base TEXT;
    v_candidate TEXT;
    v_length INTEGER;
    v_min INTEGER;
    v_range INTEGER;
    v_start INTEGER;
    v_offset INTEGER;
    v_suffix INTEGER;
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

    -- Use only the first name.
    v_first_name := SPLIT_PART(v_name, ' ', 1);

    v_base := REGEXP_REPLACE(
        LOWER(v_first_name),
        '[^a-z0-9]',
        '',
        'g'
    );

    IF v_base = '' THEN
        v_base := 'staff';
    END IF;

    v_base := LEFT(v_base, 48);

    -- Serialize generation globally to prevent concurrent collisions.
    PERFORM pg_catalog.pg_advisory_xact_lock(
        726194203::BIGINT
    );

    -- Start with 4 digits, expand to 5 and then 6 if necessary.
    FOR v_length IN 4..6 LOOP

        v_min := POWER(10, v_length - 1)::INTEGER;
        v_range := (
            POWER(10, v_length)::INTEGER - v_min
        );

        -- Random starting point for this suffix length.
        v_start := FLOOR(
            pg_catalog.random() * v_range
        )::INTEGER;

        -- Search the entire available suffix space if needed.
        FOR v_offset IN 0..(v_range - 1) LOOP

            v_suffix := v_min + (
                (v_start + v_offset) % v_range
            );

            v_candidate :=
                v_base
                || v_suffix::TEXT
                || '@bombaydesk.com';

            IF NOT EXISTS (
                SELECT 1
                FROM public.staff_identities si
                WHERE LOWER(si.staff_id) = LOWER(v_candidate)
            ) THEN
                RETURN v_candidate;
            END IF;

        END LOOP;

    END LOOP;

    RAISE EXCEPTION
        'Unable to generate a unique Staff ID for this employee.';
END;
$$;

COMMIT;
