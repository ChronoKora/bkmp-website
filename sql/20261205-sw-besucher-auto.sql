-- ============================================================
-- Bkmp - SW-Besucher automatisch aus ChronoKit (05.12.2026)
-- ============================================================
-- Supabase Dashboard > SQL Editor > New query > diesen Inhalt ausfuehren.
-- Sicher mehrfach ausfuehrbar. Braucht sql/20260829-sw-daily-stats.sql (Tabelle
-- public.sw_daily_stats) - laeuft laut CLAUDE.md schon.
--
-- Worum es geht: ChronoKit liest im Spiel auf CB1 bis CB6 die "Besuche letzte 24h" von
-- /sw bk (und den Top-5-Platz). Sein Server (chronokit-mimis.vercel.app, lib/sw.js) schickt
-- jeden Tag mit allen 6 CBs an api/sw-besucher-auto-import.js, das diese Funktion aufruft.
--
-- Regeln:
--   * Neue Spalte "quelle": 'chronokit' = automatisch, 'hand' = von Hand (Admin-Seite).
--     Bestehende Zeilen bleiben NULL und zaehlen wie von Hand.
--   * Ein Trigger setzt bei JEDEM Schreiben, das nicht vom Server (service_role) kommt,
--     quelle = 'hand'. Die Admin-Seite muss dafuer nichts mitschicken; wer einen
--     automatischen Tag von Hand korrigiert, macht ihn damit zu einem Hand-Tag.
--   * Die Automatik schreibt nur Tage, die es noch nicht gibt oder die sie selbst geschrieben
--     hat. Von Hand eingetragene Tage bleiben unveraendert (Antwort "pruefen").
--   * Nur der Server darf die Funktion aufrufen (service_role); anon und angemeldete Nutzer
--     nicht.
-- ============================================================

alter table public.sw_daily_stats add column if not exists quelle text;

alter table public.sw_daily_stats drop constraint if exists sw_daily_stats_quelle_check;
alter table public.sw_daily_stats add constraint sw_daily_stats_quelle_check
  check (quelle is null or quelle in ('hand', 'chronokit'));

-- Alles, was nicht vom Server kommt, ist von Hand.
create or replace function public.sw_daily_stats_set_quelle()
returns trigger
language plpgsql
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    new.quelle := 'hand';
  end if;
  return new;
end;
$$;

drop trigger if exists sw_daily_stats_set_quelle_trg on public.sw_daily_stats;
create trigger sw_daily_stats_set_quelle_trg
  before insert or update on public.sw_daily_stats
  for each row
  execute function public.sw_daily_stats_set_quelle();

-- Die Tage aus ChronoKit eintragen. p_tage: [{datum:'2026-12-04', cb1:{besucher, rang}, ...}]
-- Antwort: [{date, status:'gebucht'|'pruefen', note}]
create or replace function public.sw_daily_stats_auto(p_tage jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tag jsonb;
  v_date date;
  v_have public.sw_daily_stats%rowtype;
  v_out jsonb := '[]'::jsonb;
  v_n int[];
  v_r text[];
  v_cb text;
  v_i int;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if jsonb_typeof(p_tage) <> 'array' or jsonb_array_length(p_tage) > 31 then
    raise exception 'invalid_days' using errcode = '22023';
  end if;
  for v_tag in select * from jsonb_array_elements(p_tage) loop
    v_date := (v_tag ->> 'datum')::date;
    v_n := array[]::int[];
    v_r := array[]::text[];
    for v_i in 1..6 loop
      v_cb := 'cb' || v_i;
      if not (v_tag ? v_cb) or (v_tag -> v_cb ->> 'besucher') is null then
        raise exception 'missing_cb %', v_cb using errcode = '22023';
      end if;
      v_n := v_n || greatest(0, (v_tag -> v_cb ->> 'besucher')::int);
      v_r := v_r || case when (v_tag -> v_cb ->> 'rang') in ('1', '2', '3', '4', '5', 'not_in_top5')
        then (v_tag -> v_cb ->> 'rang') else null end;
    end loop;

    select * into v_have from public.sw_daily_stats where stat_date = v_date for update;
    if not found then
      insert into public.sw_daily_stats (stat_date, quelle,
        cb1_visitors, cb1_rank, cb2_visitors, cb2_rank, cb3_visitors, cb3_rank,
        cb4_visitors, cb4_rank, cb5_visitors, cb5_rank, cb6_visitors, cb6_rank)
      values (v_date, 'chronokit',
        v_n[1], v_r[1], v_n[2], v_r[2], v_n[3], v_r[3], v_n[4], v_r[4], v_n[5], v_r[5], v_n[6], v_r[6]);
      v_out := v_out || jsonb_build_object('date', v_date, 'status', 'gebucht', 'note', '');
    elsif v_have.quelle = 'chronokit' then
      update public.sw_daily_stats set
        cb1_visitors = v_n[1], cb1_rank = v_r[1], cb2_visitors = v_n[2], cb2_rank = v_r[2],
        cb3_visitors = v_n[3], cb3_rank = v_r[3], cb4_visitors = v_n[4], cb4_rank = v_r[4],
        cb5_visitors = v_n[5], cb5_rank = v_r[5], cb6_visitors = v_n[6], cb6_rank = v_r[6]
      where stat_date = v_date;
      v_out := v_out || jsonb_build_object('date', v_date, 'status', 'gebucht', 'note', '');
    else
      v_out := v_out || jsonb_build_object('date', v_date, 'status', 'pruefen',
        'note', 'Schon von Hand eingetragen, bleibt so');
    end if;
  end loop;
  return v_out;
end;
$$;

revoke all on function public.sw_daily_stats_auto(jsonb) from public;
revoke all on function public.sw_daily_stats_auto(jsonb) from anon, authenticated;
grant execute on function public.sw_daily_stats_auto(jsonb) to service_role;
