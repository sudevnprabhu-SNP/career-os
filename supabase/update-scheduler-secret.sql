-- Rotate the Vault-stored scheduler credential after replacing the exposed/incorrect key.
-- Run this in the Supabase SQL Editor only; do NOT fill this placeholder in the public GitHub file.
-- First rotate/create a NEW default Secret API key (sb_secret_...) for this same project.
-- Paste that new key directly into the SQL Editor where shown below.

select vault.update_secret(
  (select id from vault.secrets where name = 'career_os_scheduler_secret' limit 1),
  'REPLACE_WITH_NEW_SUPABASE_SECRET_KEY',
  'career_os_scheduler_secret'
);

-- Safe verification: displays only the prefix and length, never the full key.
select
  name,
  left(decrypted_secret, 10) as key_prefix,
  length(decrypted_secret) as key_length,
  updated_at
from vault.decrypted_secrets
where name = 'career_os_scheduler_secret';
