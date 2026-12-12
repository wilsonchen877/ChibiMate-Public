-- NOTE: Before running in Supabase SQL Editor, replace all 'admin@example.com' placeholders with your own admin email.
-- ============================================================================
-- ChibiMate 雲端角色快取池與站長審核機制安全加固 SQL (Supabase SQL Editor 直接貼上執行)
-- 目標：
-- 1. 為 `public.character_variant_pool` 與 `public.shared_character_pool` 補齊
--    `status` ('pending' | 'approved') 與 `is_approved` (boolean) 審核狀態欄位，預設一律為待審核 ('pending' / false)。
-- 2. 建立自動雙向同步 Trigger：確保更新 `status = 'approved'` 時自動同步 `is_approved = true`（反之亦然）。
-- 3. 嚴格鎖死 RLS (Row Level Security)：
--    - 一般使用者 (anon / authenticated) SELECT 僅能讀取 `status = 'approved' AND is_approved = true` 的已審核快取！
--    - 一般使用者 INSERT 新繪製角色時，強制限制只能寫入 `status = 'pending' AND is_approved = false`！
--    - 唯獨站長本人 (admin@example.com) 擁有完整 SELECT (含 pending) / INSERT / UPDATE (審核通過) / DELETE 權限！
-- ============================================================================

BEGIN;

-- 1. 確保 `public.character_variant_pool` 具備審核狀態欄位 (`status` & `is_approved`)
ALTER TABLE IF EXISTS public.character_variant_pool
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS is_approved boolean NOT NULL DEFAULT false;

-- 2. 確保 `public.shared_character_pool` 具備審核狀態欄位 (`status` & `is_approved`)
ALTER TABLE IF EXISTS public.shared_character_pool
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS is_approved boolean NOT NULL DEFAULT false;

-- 3. 建立自動同步 `status` 與 `is_approved` 的 Trigger Function
CREATE OR REPLACE FUNCTION public.sync_character_pool_approval_flags()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- 非站長寫入時強制鎖定為 pending / false
    IF lower(coalesce(auth.jwt() ->> 'email', '')) <> 'admin@example.com' THEN
      NEW.status := 'pending';
      NEW.is_approved := false;
    ELSE
      IF NEW.status = 'approved' OR NEW.is_approved = true THEN
        NEW.status := 'approved';
        NEW.is_approved := true;
      ELSE
        NEW.status := 'pending';
        NEW.is_approved := false;
      END IF;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      IF NEW.status = 'approved' THEN
        NEW.is_approved := true;
      ELSE
        NEW.status := 'pending';
        NEW.is_approved := false;
      END IF;
    ELSIF NEW.is_approved IS DISTINCT FROM OLD.is_approved THEN
      IF NEW.is_approved = true THEN
        NEW.status := 'approved';
      ELSE
        NEW.status := 'pending';
        NEW.is_approved := false;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_character_variant_pool_approval ON public.character_variant_pool;
CREATE TRIGGER trg_sync_character_variant_pool_approval
  BEFORE INSERT OR UPDATE ON public.character_variant_pool
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_character_pool_approval_flags();

DROP TRIGGER IF EXISTS trg_sync_shared_character_pool_approval ON public.shared_character_pool;
CREATE TRIGGER trg_sync_shared_character_pool_approval
  BEFORE INSERT OR UPDATE ON public.shared_character_pool
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_character_pool_approval_flags();

-- 4. 校正現有資料列之 `status` 與 `is_approved` 一致性
UPDATE public.shared_character_pool
SET
  status = CASE WHEN status = 'approved' OR is_approved = true THEN 'approved' ELSE 'pending' END,
  is_approved = CASE WHEN status = 'approved' OR is_approved = true THEN true ELSE false END;

UPDATE public.character_variant_pool
SET
  status = CASE WHEN status = 'approved' AND is_approved = true THEN 'approved' ELSE 'pending' END,
  is_approved = CASE WHEN status = 'approved' AND is_approved = true THEN true ELSE false END;

-- 5. 建立加速查詢索引
CREATE INDEX IF NOT EXISTS idx_character_variant_pool_status_key
  ON public.character_variant_pool (status, is_approved, character_key);

CREATE INDEX IF NOT EXISTS idx_shared_character_pool_status_norm
  ON public.shared_character_pool (status, is_approved, normalized_name);

-- 6. 啟用並嚴格設定 `public.character_variant_pool` RLS 政策
ALTER TABLE public.character_variant_pool ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read approved character variants" ON public.character_variant_pool;
DROP POLICY IF EXISTS "Anyone can read character_variant_pool" ON public.character_variant_pool;
DROP POLICY IF EXISTS "Users can insert pending character variants" ON public.character_variant_pool;
DROP POLICY IF EXISTS "Webmaster full access character_variant_pool" ON public.character_variant_pool;

-- 6A. 一般玩家僅能讀取 `status = 'approved' AND is_approved = true` 的已審核快取
CREATE POLICY "Public can read approved character variants"
  ON public.character_variant_pool
  FOR SELECT
  TO anon, authenticated
  USING (
    (status = 'approved' AND is_approved = true)
    OR lower(coalesce(auth.jwt() ->> 'email', '')) = 'admin@example.com'
  );

-- 6B. 一般玩家新繪製角色上傳時，僅允許寫入 `status = 'pending' AND is_approved = false`
CREATE POLICY "Users can insert pending character variants"
  ON public.character_variant_pool
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    (status = 'pending' AND is_approved = false)
    OR lower(coalesce(auth.jwt() ->> 'email', '')) = 'admin@example.com'
  );

-- 6C. 站長本人擁有完整 CRUD 審核與管理權限
CREATE POLICY "Webmaster full access character_variant_pool"
  ON public.character_variant_pool
  FOR ALL
  TO authenticated
  USING (lower(coalesce(auth.jwt() ->> 'email', '')) = 'admin@example.com')
  WITH CHECK (lower(coalesce(auth.jwt() ->> 'email', '')) = 'admin@example.com');

-- 7. 啟用並嚴格設定 `public.shared_character_pool` RLS 政策
ALTER TABLE public.shared_character_pool ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read approved shared characters" ON public.shared_character_pool;
DROP POLICY IF EXISTS "Anyone can read shared_character_pool" ON public.shared_character_pool;
DROP POLICY IF EXISTS "Users can insert pending shared characters" ON public.shared_character_pool;
DROP POLICY IF EXISTS "Webmaster full access shared_character_pool" ON public.shared_character_pool;

-- 7A. 一般玩家僅能讀取 `status = 'approved' AND is_approved = true` 的已審核角色
CREATE POLICY "Public can read approved shared characters"
  ON public.shared_character_pool
  FOR SELECT
  TO anon, authenticated
  USING (
    (status = 'approved' AND is_approved = true)
    OR lower(coalesce(auth.jwt() ->> 'email', '')) = 'admin@example.com'
  );

-- 7B. 一般玩家新生成角色送審時，僅允許寫入 `status = 'pending' AND is_approved = false`
CREATE POLICY "Users can insert pending shared characters"
  ON public.shared_character_pool
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    (status = 'pending' AND is_approved = false)
    OR lower(coalesce(auth.jwt() ->> 'email', '')) = 'admin@example.com'
  );

-- 7C. 站長本人擁有完整 CRUD 審核與管理權限
CREATE POLICY "Webmaster full access shared_character_pool"
  ON public.shared_character_pool
  FOR ALL
  TO authenticated
  USING (lower(coalesce(auth.jwt() ->> 'email', '')) = 'admin@example.com')
  WITH CHECK (lower(coalesce(auth.jwt() ->> 'email', '')) = 'admin@example.com');

COMMIT;
