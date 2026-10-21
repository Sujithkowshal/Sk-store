-- SK Store schema extensions.
-- Run this in the Supabase SQL editor (as the project owner).
-- Additive only: does not disable RLS or expose service-role access.

-- ---------------------------------------------------------------------------
-- Catalog columns
-- ---------------------------------------------------------------------------
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_admin boolean NOT NULL DEFAULT false;

-- Guest checkout stores a NULL user_id. Only the server API creates orders.
ALTER TABLE public.orders ALTER COLUMN user_id DROP NOT NULL;

-- Keep the database's order-state checks in sync with checkout/admin API states.
-- COD orders use payment_status='cod'; payment review and fulfillment also have
-- explicit statuses in server/api.ts.
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_payment_status_check;
ALTER TABLE public.orders
  ADD CONSTRAINT orders_payment_status_check
  CHECK (payment_status IN ('pending', 'cod', 'paid', 'failed', 'refunded'));

ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE public.orders
  ADD CONSTRAINT orders_status_check
  CHECK (status IN (
    'pending', 'confirmed', 'paid', 'processing', 'payment_review',
    'dispatched', 'shipped', 'delivered', 'cancelled', 'refunded'
  ));

CREATE UNIQUE INDEX IF NOT EXISTS products_slug_key ON public.products (slug);

-- ---------------------------------------------------------------------------
-- Admin check (SECURITY DEFINER reads profiles.is_admin; clients cannot spoof)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT p.is_admin FROM public.profiles p WHERE p.id = auth.uid()),
    false
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- This service-only function decrements all order stock in one transaction.
CREATE OR REPLACE FUNCTION public.reserve_store_order_inventory(p_order_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  order_payment_status text;
  order_metadata jsonb;
  order_item record;
BEGIN
  SELECT payment_status, metadata INTO order_payment_status, order_metadata
  FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF order_metadata->>'inventoryReserved' = 'true' THEN RETURN true; END IF;
  IF order_payment_status NOT IN ('paid', 'cod') THEN
    RAISE EXCEPTION 'Order is not ready for inventory reservation';
  END IF;

  FOR order_item IN
    SELECT product_id, SUM(quantity)::integer AS quantity
    FROM public.order_items
    WHERE order_id = p_order_id AND product_id IS NOT NULL
    GROUP BY product_id
    ORDER BY product_id
  LOOP
    UPDATE public.products
    SET stock = stock - order_item.quantity
    WHERE id = order_item.product_id AND stock >= order_item.quantity;
    IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient stock for product %', order_item.product_id; END IF;
  END LOOP;

  UPDATE public.orders
  SET metadata = COALESCE(metadata, '{}'::jsonb) || '{"inventoryReserved":true}'::jsonb
  WHERE id = p_order_id;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.reserve_store_order_inventory(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_store_order_inventory(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.protect_profile_admin_flag()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Browser clients cannot grant themselves admin. SQL editor (no JWT) still can.
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL THEN
      NEW.is_admin := false;
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.is_admin IS DISTINCT FROM OLD.is_admin
     AND auth.uid() IS NOT NULL
     AND NOT public.is_admin() THEN
    NEW.is_admin := OLD.is_admin;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.protect_profile_admin_flag() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS protect_profile_admin_flag ON public.profiles;
CREATE TRIGGER protect_profile_admin_flag
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_admin_flag();

-- ---------------------------------------------------------------------------
-- Auto-create a profile on signup
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- Policies (created only if missing — existing policies are left intact)
-- ---------------------------------------------------------------------------
-- All catalog, inventory, order, and fulfillment writes are restricted to the trusted server API.
DROP POLICY IF EXISTS sk_admin_insert_products ON public.products;
DROP POLICY IF EXISTS sk_admin_update_products ON public.products;
DROP POLICY IF EXISTS sk_orders_insert_own ON public.orders;
DROP POLICY IF EXISTS sk_orders_update_admin ON public.orders;
DROP POLICY IF EXISTS sk_order_items_insert_own ON public.order_items;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'categories' AND policyname = 'sk_public_read_categories') THEN
    CREATE POLICY sk_public_read_categories ON public.categories
      FOR SELECT USING (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'products' AND policyname = 'sk_public_read_active_products') THEN
    CREATE POLICY sk_public_read_active_products ON public.products
      FOR SELECT USING (is_active = true OR public.is_admin());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'orders' AND policyname = 'sk_orders_select_own_or_admin') THEN
    CREATE POLICY sk_orders_select_own_or_admin ON public.orders
      FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'orders' AND policyname = 'sk_admin_select_orders') THEN
    CREATE POLICY sk_admin_select_orders ON public.orders
      FOR SELECT TO authenticated USING (public.is_admin());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'order_items' AND policyname = 'sk_order_items_select_own_or_admin') THEN
    CREATE POLICY sk_order_items_select_own_or_admin ON public.order_items
      FOR SELECT USING (
        EXISTS (
          SELECT 1 FROM public.orders o
          WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin())
        )
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'order_items' AND policyname = 'sk_admin_select_order_items') THEN
    CREATE POLICY sk_admin_select_order_items ON public.order_items
      FOR SELECT TO authenticated USING (public.is_admin());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'sk_profiles_select_own_or_admin') THEN
    CREATE POLICY sk_profiles_select_own_or_admin ON public.profiles
      FOR SELECT USING (auth.uid() = id OR public.is_admin());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'sk_admin_select_profiles') THEN
    CREATE POLICY sk_admin_select_profiles ON public.profiles
      FOR SELECT TO authenticated USING (public.is_admin());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'sk_profiles_insert_own') THEN
    CREATE POLICY sk_profiles_insert_own ON public.profiles
      FOR INSERT WITH CHECK (auth.uid() = id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'sk_profiles_update_own') THEN
    CREATE POLICY sk_profiles_update_own ON public.profiles
      FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- Connect images for the three existing sample products
-- ---------------------------------------------------------------------------
UPDATE public.products
SET image_url = 'https://lh3.googleusercontent.com/aida-public/AB6AXuAZ1At3PS8FeEco00UUh2t-ogT-2hdYlePmGT-vuUQ11sJpVamn5QRJbzNI-KblnktYsjj463ev2WYF3bGOIbboKY3vIt8eGKRGVM3sspGZol5ZM_rvZRPnyPkrcDTCikzWn4hoNL8XFEX9kmHpM2vcI5HH-YSjVwA06nf0e6XDCS7zzUJ10DgNgMK3ef4UnJEQ7VNdGQ2Y5jmVYyuxVnB3YmfQm7iQ8wie5mJh_jBDDWUI62ivKTH7kw'
WHERE slug = 'oversized-black-hoodie';

UPDATE public.products
SET image_url = 'https://lh3.googleusercontent.com/aida-public/AB6AXuCF2tvSmXUVtGlYp5fg0RzcoicpmMWLPZjfOnaI0Yz9bqcBeignX_TX7LsoEbxYjN5SmISh7LXjeXIpq59ezMFwFZohLB_zQhkCUOJW4SrU2FormLDZljfwE9YB08lUJl-6NdFtQ3Dyj6F9eyiwA2_bsLOzcnmfOmoxMr0CyKsoRETkaAnKzY8qmbWQ4QQwj2i2iLHscicrx1qZK_xUD4s2iKDVPZkxM2ZokktTK2ZtjnSYXnShDr70AA'
WHERE slug = 'classic-wristwatch';

UPDATE public.products
SET image_url = 'https://lh3.googleusercontent.com/aida-public/AB6AXuDyTWWmnextV4_Vav7ZRsWnE2KcamMbLo7kSwzuOzTzXR3kBAHiyg-m3oHbi-7evSnVaMefTX_Xtq3kT-fybAaIDMJg7GugYzgPeGUtc2aUULLeh7gcR-OJAmhSYhV75FoY3D1V8_sGnrWvKNy4-cu_iAx2EjpkZEbrz4Gl7JGemWG7YS-4hJqjcvmmpIFjRwO6pfnU3A-xy5pHTd20LBY1zuaFroc-uEOdG1CuzwqvceoZsh7He_5sbA'
WHERE slug = 'silver-pendant';

-- After you create your account in the storefront, promote it (run once):
-- UPDATE public.profiles SET is_admin = true WHERE id = '<your-auth-user-uuid>';
--
-- Admin users can then publish the full Stitch catalogue from OPS CONTROL CENTER.
