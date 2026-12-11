-- =============================================================================
-- Africa Security : paramètres de la messagerie (une seule boîte)
-- Saisis par l'administrateur dans l'application (Messagerie > Configuration).
-- Le mot de passe est chiffré par le serveur Next.js (AES-256-GCM) avant
-- d'arriver en base : la base seule ne permet pas de le lire.
-- Accès : administrateur uniquement, en lecture comme en écriture.
-- À exécuter après 20261209000100_letters.sql.
-- =============================================================================

create table public.mail_settings (
  id smallint primary key default 1 check (id = 1),
  imap_host text check (imap_host is null or char_length(imap_host) <= 255),
  imap_port integer not null default 993 check (imap_port between 1 and 65535),
  imap_secure boolean not null default true,
  smtp_host text check (smtp_host is null or char_length(smtp_host) <= 255),
  smtp_port integer not null default 465 check (smtp_port between 1 and 65535),
  smtp_secure boolean not null default true,
  username text check (username is null or char_length(username) <= 255),
  password_encrypted text check (password_encrypted is null or char_length(password_encrypted) <= 2000),
  from_name text check (from_name is null or char_length(from_name) <= 200),
  from_address text check (from_address is null or char_length(from_address) <= 255),
  save_sent boolean not null default true,
  updated_by uuid references auth.users (id) on delete set null default auth.uid(),
  updated_at timestamptz not null default now()
);

insert into public.mail_settings (id) values (1);

create trigger mail_settings_updated_at before update on public.mail_settings
  for each row execute function public.set_updated_at();

create function public.mail_settings_before_update()
returns trigger language plpgsql
as $$
begin
  new.id := 1;
  new.updated_by := auth.uid();
  return new;
end;
$$;

create trigger mail_settings_before_update before update on public.mail_settings
  for each row execute function public.mail_settings_before_update();

-- Journal : seule l'adresse figure dans le libellé, jamais le mot de passe.
create trigger audit_mail_settings after update on public.mail_settings
  for each row execute function public.audit_row('username');

-- Droits et RLS -----------------------------------------------------------------
revoke all on public.mail_settings from anon, authenticated;
grant select, update on public.mail_settings to authenticated;
grant all on public.mail_settings to service_role;

alter table public.mail_settings enable row level security;

create policy "mail_settings: lecture admin" on public.mail_settings
  for select to authenticated using ((select public.has_role('admin')));
create policy "mail_settings: modification admin" on public.mail_settings
  for update to authenticated
  using ((select public.has_role('admin')))
  with check ((select public.has_role('admin')));
