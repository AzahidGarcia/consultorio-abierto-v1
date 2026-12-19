-- Storage bucket for payment receipts (transfer comprobantes)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'payment-receipts',
  'payment-receipts',
  true,
  10485760, -- 10 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- Superadmin can upload/read/delete
CREATE POLICY "superadmin_receipts_all"
  ON storage.objects FOR ALL
  TO authenticated
  USING (
    bucket_id = 'payment-receipts'
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true
    )
  )
  WITH CHECK (
    bucket_id = 'payment-receipts'
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() AND role = 'superadmin' AND is_active = true
    )
  );

-- Public read (receipts are public URLs)
CREATE POLICY "public_receipts_read"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'payment-receipts');
