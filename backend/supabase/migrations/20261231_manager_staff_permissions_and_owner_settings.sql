BEGIN;

-- ============================================================
-- BOMBAY DESK
-- OWNER-ONLY RESTAURANT SETTINGS
-- Staff RPCs already support Owner + Manager.
-- ============================================================

-- Secure helper: check the calling user's active Owner membership.

CREATE OR REPLACE FUNCTION public._bombay_desk_is_active_restaurant_owner_v1(
  p_restaurant_id UUID
)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.restaurant_members AS rm
    WHERE rm.restaurant_id = p_restaurant_id
      AND rm.user_id = auth.uid()
      AND rm.role::TEXT = 'owner'
      AND rm.is_active = TRUE
  );
$function$;

REVOKE ALL ON FUNCTION
  public._bombay_desk_is_active_restaurant_owner_v1(UUID)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION
  public._bombay_desk_is_active_restaurant_owner_v1(UUID)
TO authenticated;

-- Preserve existing permissive policies.
-- Add restrictive Owner-only write policies.

DROP POLICY IF EXISTS
  "owner only insert restaurant settings"
  ON public.restaurant_settings;

CREATE POLICY "owner only insert restaurant settings"
ON public.restaurant_settings
AS RESTRICTIVE
FOR INSERT
TO authenticated
WITH CHECK (
  public._bombay_desk_is_active_restaurant_owner_v1(
    restaurant_settings.restaurant_id
  )
);

DROP POLICY IF EXISTS
  "owner only update restaurant settings"
  ON public.restaurant_settings;

CREATE POLICY "owner only update restaurant settings"
ON public.restaurant_settings
AS RESTRICTIVE
FOR UPDATE
TO authenticated
USING (
  public._bombay_desk_is_active_restaurant_owner_v1(
    restaurant_settings.restaurant_id
  )
)
WITH CHECK (
  public._bombay_desk_is_active_restaurant_owner_v1(
    restaurant_settings.restaurant_id
  )
);

DROP POLICY IF EXISTS
  "owner only delete restaurant settings"
  ON public.restaurant_settings;

CREATE POLICY "owner only delete restaurant settings"
ON public.restaurant_settings
AS RESTRICTIVE
FOR DELETE
TO authenticated
USING (
  public._bombay_desk_is_active_restaurant_owner_v1(
    restaurant_settings.restaurant_id
  )
);

COMMIT;
