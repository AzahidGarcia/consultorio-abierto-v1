CREATE TABLE public.donations (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_name      TEXT        NOT NULL,
  amount          NUMERIC     NOT NULL CHECK (amount > 0),
  payment_method  TEXT        NOT NULL DEFAULT 'transfer' CHECK (payment_method IN ('transfer', 'cash')),
  reason          TEXT,
  receipt_url     TEXT,
  notes           TEXT,
  recorded_by     UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "donations_superadmin_all" ON public.donations
  TO authenticated
  USING (get_user_role() = 'superadmin')
  WITH CHECK (get_user_role() = 'superadmin');

CREATE POLICY "donations_readonly_select" ON public.donations
  FOR SELECT TO authenticated
  USING (get_user_role() = 'readonly');
