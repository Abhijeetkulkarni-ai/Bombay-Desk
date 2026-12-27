
CREATE OR REPLACE FUNCTION public.get_cashier_pin_login_v1(
    p_email TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
    v_result JSONB;
BEGIN
    IF p_email IS NULL OR LENGTH(TRIM(p_email)) = 0 THEN
        RETURN JSONB_BUILD_OBJECT('success', FALSE);
    END IF;

    SELECT JSONB_BUILD_OBJECT(
        'user_id', sc.user_id,

        -- Private Supabase Auth email.
        'email', au.email,

        -- Public Staff ID.
        'staff_id', si.staff_id,

        'restaurant_id', sc.restaurant_id,
        'branch_id', bm.branch_id,

        -- Authoritative employee role.
        'role', rm.role::TEXT,

        -- PIN verification credentials.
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

    WHERE LOWER(si.staff_id) = LOWER(TRIM(p_email))
      AND sc.is_active = TRUE
      AND sc.pin_hash IS NOT NULL
      AND sc.pin_hash <> '!PENDING_PIN_SETUP!'

      -- Only supported employee roles can use staff PIN login.
      AND rm.role IN (
          'manager'::public.user_role,
          'cashier'::public.user_role,
          'kitchen'::public.user_role,
          'waiter'::public.user_role,
          'inventory'::public.user_role
      )

    ORDER BY bm.created_at ASC
    LIMIT 1;

    RETURN COALESCE(
        v_result,
        JSONB_BUILD_OBJECT('success', FALSE)
    );
END;
$function$;
