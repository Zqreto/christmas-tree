begin;

create table public.cartas (
  id uuid primary key default gen_random_uuid(),
  alias text not null default '' check (char_length(alias) <= 30),
  mensaje text not null check (
    char_length(mensaje) <= 600
    and char_length(regexp_replace(mensaje, '^[[:space:]]+|[[:space:]]+$', '', 'g')) >= 5
  ),
  color text not null constraint cartas_color_check check (
    color in ('rojo', 'dorado', 'verde')
    or (char_length(color) = 7 and color ~ '^#[0-9a-fA-F]{6}$')
  ),
  creada_en timestamptz not null default now(),
  aprobada boolean not null default false
);

create index cartas_publicadas_recientes
  on public.cartas (creada_en desc, id desc) where aprobada;

alter table public.cartas enable row level security;

revoke all on table public.cartas from public, anon, authenticated;
grant select (id, alias, mensaje, color, creada_en) on public.cartas to anon;
grant insert (alias, mensaje, color) on public.cartas to anon;

create policy "Cualquiera puede leer cartas aprobadas"
  on public.cartas for select to anon
  using (aprobada);

create policy "Cualquiera puede enviar cartas pendientes"
  on public.cartas for insert to anon
  with check (not aprobada);

commit;
