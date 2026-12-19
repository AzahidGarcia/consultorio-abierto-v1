-- Add username, phone, email, must_change_password to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS username TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;

-- Populate from auth.users
UPDATE public.profiles p
SET username = lower(split_part(au.email, '@', 1)), email = lower(au.email)
FROM auth.users au
WHERE p.user_id = au.id AND p.username IS NULL;

-- Handle duplicate prefixes
DO $$
DECLARE r RECORD; ctr INT;
BEGIN
  FOR r IN SELECT username FROM public.profiles WHERE username IS NOT NULL GROUP BY username HAVING COUNT(*) > 1 LOOP
    ctr := 1;
    FOR r IN SELECT user_id FROM public.profiles WHERE username = r.username ORDER BY created_at LOOP
      UPDATE public.profiles SET username = r.username || ctr WHERE user_id = r.user_id;
      ctr := ctr + 1;
    END LOOP;
  END LOOP;
END $$;

ALTER TABLE public.profiles ALTER COLUMN username SET NOT NULL;
ALTER TABLE public.profiles ALTER COLUMN email SET NOT NULL;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_username_unique UNIQUE (username);
