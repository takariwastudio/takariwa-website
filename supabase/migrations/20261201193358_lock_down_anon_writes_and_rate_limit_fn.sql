-- Migración sincronizada con Supabase (20261201193358)
alter policy "Cualquiera puede enviar un brief"
  on public.briefs
  to anon
  with check (false);

alter policy "Cualquiera puede subir archivos de brief"
  on storage.objects
  to anon
  with check (false);

create or replace function public.check_rate_limit(
  p_key text,
  p_limit integer,
  p_window_ms integer
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_window interval := (p_window_ms || ' milliseconds')::interval;
  v_count integer;
  v_reset_at timestamptz;
begin
  insert into public.rate_limits (key, count, reset_at)
  values (p_key, 1, v_now + v_window)
  on conflict (key) do update
    set
      count = case
        when public.rate_limits.reset_at <= v_now then 1
        else public.rate_limits.count + 1
      end,
      reset_at = case
        when public.rate_limits.reset_at <= v_now then v_now + v_window
        else public.rate_limits.reset_at
      end
  returning count, reset_at into v_count, v_reset_at;

  return jsonb_build_object(
    'allowed', v_count <= p_limit,
    'retry_after_ms', greatest(0, floor(extract(epoch from (v_reset_at - v_now)) * 1000)::bigint)
  );
end;
$$;
