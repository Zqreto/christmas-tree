-- Para una tabla cartas ya creada con la versión anterior.
begin;

alter table public.cartas
  drop constraint if exists cartas_color_check,
  add constraint cartas_color_check check (
    color in ('rojo', 'dorado', 'verde')
    or (char_length(color) = 7 and color ~ '^#[0-9a-fA-F]{6}$')
  );

commit;
