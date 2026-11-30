-- Bkmp - Idle Drachen Dorf vom Netz nehmen (30.11.2026)
--
-- ANLASS: Supabase kostet ~30 $/Monat (Pro + Compute Small). Die Datenbank hat
-- 430 MB, davon 336 MB allein idle_player_runes. Das Spiel spielen noch ~12 Leute
-- am Tag. Entscheidung des Nutzers: Spiel komplett offline nehmen, alle Staende
-- sichern, danach Supabase Free (500 MB, 5 GB Egress).
--
-- SICHERUNG (VOR dieser Datei, 30.11.2026 01:22):
--   D:\Minecraft-Mod-Ablage\bk-sicherung-2026-11-30\
--     public.dump        pg_dump -Fc -n public (alle Tabellen, Funktionen, Daten)
--     auth-storage.dump  pg_dump -Fc -n auth -n storage (Konten)
--     public-aufbau.sql  Aufbau als lesbares SQL (Live-Stand der Funktionen)
--     csv\*.csv          jede Tabelle einzeln (124 Tabellen, 1.219.809 Zeilen)
--   Wiederherstellen einzelner Tabellen: pg_restore -t <tabelle> ... public.dump
--
-- REIHENFOLGE: ERST die Website ohne Spiel deployen (sonst schreiben offene Tabs
-- weiter), DANN diese Datei EINMAL komplett im Supabase-SQL-Editor ausfuehren.
-- Alles laeuft in EINER Transaktion: schlaegt ein Schritt fehl, bleibt alles wie
-- vorher.
--
-- WAS SIE TUT:
--  1. Die vier Konto-Funktionen ausserhalb des Spiels (Anmelden, Umbenennen,
--     Konto loeschen, Admin-Konto-loeschen) werden ohne die Spiel-Tabellen neu
--     angelegt. Grundlage ist der LIVE-Stand aus public-aufbau.sql, nicht sql/.
--  2. Geplante pg_cron-Jobs, die Spiel-Funktionen aufrufen, werden entfernt
--     (falls pg_cron ueberhaupt aktiv ist; in sql/ gibt es keine).
--  3. Die beiden Fremdschluessel von Website-Tabellen auf idle_village_skins
--     (plushie_codes.skin_id, real_money_purchases.skin_id) werden geloest. Die
--     Zeilen und Spalten selbst bleiben (real_money_purchases ist ein Kaufbeleg).
--  4. 101 Spiel-Funktionen (mit ihren Triggern), die Ranglisten-View und 71
--     Spiel-Tabellen werden geloescht. Die Tabellen bewusst OHNE cascade: haengt
--     doch noch etwas Unerwartetes daran, bricht die Transaktion ab und es
--     passiert nichts.
--  5. Changelog-Eintrag.
--  6. Am Ende: Groesse der Datenbank und die 10 groessten Tabellen.
--
-- BLEIBT: player_stats (Website-Konto), player_name_history, plushies,
-- user_plushies, plushie_codes, changelog, feedback, polls, wishes, updates,
-- streamer_links, site_flags, mod_*, card_*, partner_shop_*, investors,
-- incomes, expenses, companies, tageszaehler_*, sw_daily_stats, ...

begin;

-- ---------------------------------------------------------------- 1. Konten

create or replace function public.claim_player_row(p_name_key text) returns void
    language plpgsql security definer
    set search_path to 'public'
    as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;
  update public.player_stats set auth_user_id = v_uid where name_key = p_name_key and auth_user_id is null;
end;
$$;

create or replace function public.rename_player_account(p_new_name text) returns void
    language plpgsql security definer
    set search_path to 'public'
    as $$
declare
  v_uid uuid := auth.uid();
  v_new_name text := trim(p_new_name);
  v_new_key text := lower(v_new_name);
  v_old_row public.player_stats%rowtype;
  v_conflict_owner uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;
  if v_new_key = '' or length(v_new_key) > 32 then
    raise exception 'invalid_name';
  end if;
  if public.is_name_blocked(v_new_name) then
    raise exception 'name_blocked';
  end if;

  select * into v_old_row from public.player_stats where auth_user_id = v_uid limit 1;
  if not found then
    raise exception 'no_account';
  end if;

  if v_old_row.name_key = v_new_key then
    raise exception 'same_name';
  end if;

  if v_old_row.last_name_change_at is not null and v_old_row.last_name_change_at > now() - interval '30 days' then
    raise exception 'cooldown_active';
  end if;

  select auth_user_id into v_conflict_owner from public.player_stats where name_key = v_new_key limit 1;
  if found and v_conflict_owner is distinct from v_uid then
    raise exception 'name_taken';
  end if;

  insert into public.player_name_history (auth_user_id, old_name, new_name)
  values (v_uid, v_old_row.display_name, v_new_name);

  update public.player_stats
  set name_key = v_new_key, display_name = v_new_name, last_name_change_at = now()
  where auth_user_id = v_uid;

  update public.user_plushies
  set name_key = v_new_key, display_name = v_new_name
  where name_key = v_old_row.name_key;

  update auth.users
  set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('display_name', v_new_name)
  where id = v_uid;
end;
$$;

create or replace function public.delete_own_player_account() returns void
    language plpgsql security definer
    set search_path to 'public', 'auth'
    as $$
declare
  v_uid uuid := auth.uid();
  v_name_key text;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  select coalesce(ps.name_key, lower(ps.display_name)) into v_name_key
  from public.player_stats ps
  where ps.auth_user_id = v_uid
  limit 1;

  delete from public.wish_votes where auth_user_id = v_uid;
  if v_name_key is not null then
    delete from public.user_plushies where name_key = v_name_key;
  end if;
  delete from public.player_stats where auth_user_id = v_uid;
  delete from auth.users where id = v_uid;
end;
$$;

create or replace function public.admin_delete_player_account(p_auth_user_id uuid) returns text
    language plpgsql security definer
    set search_path to 'public', 'auth'
    as $$
declare
  v_name_key text;
  v_display_name text;
begin
  if not public.is_active_admin() then
    raise exception 'not_admin';
  end if;
  if p_auth_user_id is null then
    raise exception 'invalid_target';
  end if;

  select ps.name_key, ps.display_name into v_name_key, v_display_name
  from public.player_stats ps where ps.auth_user_id = p_auth_user_id limit 1;

  delete from public.wish_votes where auth_user_id = p_auth_user_id;
  if v_name_key is not null then
    delete from public.user_plushies where name_key = v_name_key;
  end if;
  delete from public.poll_votes where auth_user_id = p_auth_user_id;
  delete from public.player_stats where auth_user_id = p_auth_user_id;
  delete from auth.users where id = p_auth_user_id;

  return coalesce(v_display_name, 'Unbekannt');
end;
$$;

-- ---------------------------------------------------------------- 2. pg_cron

do $$
declare
  r record;
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    for r in execute $q$
      select jobid, jobname, command from cron.job
      where command ~* '(idle_|raid_|guild_|dungeon_|dragon_|expedition_|village_|event_tick|special_event|arena_|player_heartbeat|player_presence)'
    $q$ loop
      raise notice 'pg_cron-Job entfernt: % (%)', r.jobname, r.command;
      perform cron.unschedule(r.jobid);
    end loop;
  end if;
end;
$$;

-- ---------------------------------------------------------------- 3. Fremdschluessel loesen

alter table public.plushie_codes drop constraint if exists plushie_codes_skin_id_fkey;
alter table public.real_money_purchases drop constraint if exists real_money_purchases_skin_id_fkey;

-- ---------------------------------------------------------------- 4. Spiel entfernen

-- Erst die Spiel-Funktionen (manche nehmen Spiel-Tabellen als Parametertyp,
-- dann laesst sich die Tabelle nicht vorher loeschen). cascade nimmt nur die
-- Trigger auf Spiel-Tabellen mit; per Live-Aufbau geprueft: keine Website-
-- Tabelle, Regel oder Funktion ruft eine dieser Funktionen auf.
do $$
declare
  v_names text[] := array[
    'admin_event_list','admin_event_overview','admin_event_player_detail','admin_event_players',
    'admin_event_quests','admin_event_timeline','arena_attack','bkmp_event_modifier','buy_guild_slot',
    'cancel_guild_join_request','claim_epic_dragon_egg','contribute_gold','create_guild',
    'delete_guild_chat_message','divine_awaken','divine_offer','divine_status','dragon_activity_tick',
    'dragon_bond_level','dragon_ensure_traits','dragon_trait_for','dungeon_claim_daily_bonus',
    'dungeon_consume_key','dungeon_daily_bonus_available','dungeon_get_all_status','dungeon_mark_progress',
    'dungeon_regen_calc','event_choose_reward','event_claim_tiers','event_client_day_cap',
    'event_generate_day','event_generate_week','event_log_day_rollover','event_metric_cap',
    'event_requirement_ok','event_scaled_target','event_server_metrics','event_tick','expedition_claim',
    'expedition_quality','expedition_quality_mult','expedition_start','expedition_status',
    'expedition_team_eval','expedition_trait_strength','get_my_guild_invite_code','guild_arena_attack',
    'guild_boss_deal_damage','guild_boss_finish','guild_boss_join','guild_level_for_xp',
    'guild_project_claim','guild_project_contribute','guild_project_ensure','guild_project_status',
    'guild_project_target','guild_project_week_start','guild_quest_contribute','guild_quest_ensure_today',
    'guild_tech_attempt_status','guild_tech_contribute','guild_tech_upgrade',
    'idle_claim_event_dragon_victory','idle_player_meta_touch','idle_player_state_anticheat_guard',
    'idle_player_state_economy_guard','idle_player_state_origin_probe','is_leaderboard_hidden',
    'join_guild','join_guild_by_code','kick_guild_member','leave_guild','player_dragon_eggs_event_guard',
    'player_dragons_graduation_unequip','player_dragons_guard_expedition','player_dragons_protect_trusted',
    'player_dragons_unique_guard','player_heartbeat','raid_boss_attack_tick','raid_deal_damage',
    'raid_finish','raid_join','regenerate_guild_invite_code','request_guild_join',
    'respond_guild_join_request','send_guild_chat_message','set_guild_member_role',
    'special_event_schedule','special_event_status_of','special_events_visible','update_guild_banner',
    'update_guild_goal','update_guild_settings','village_berlin_today','village_build',
    'village_building_level','village_gold_unit','village_seed_int','village_trade_execute',
    'village_trade_offer_ids','village_trade_offers'
  ];
  r record;
  n int := 0;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
    where ns.nspname = 'public' and p.proname = any(v_names)
  loop
    execute format('drop function if exists %s cascade', r.sig);
    n := n + 1;
  end loop;
  raise notice '% Spiel-Funktionen entfernt (mit ihren Triggern auf Spiel-Tabellen)', n;
end;
$$;

drop view if exists public.idle_player_state_leaderboard;

drop table if exists
  public.arena_battle_log,
  public.arena_ratings,
  public.dragon_species,
  public.dragon_traits,
  public.dungeon_daily_bonus,
  public.dungeon_keys,
  public.dungeon_progress,
  public.event_admin_meta,
  public.event_pass_fix_marker,
  public.event_player_day_log,
  public.event_tier_egg_catchup,
  public.expedition_events,
  public.expedition_missions,
  public.expedition_regions,
  public.guild_activity_log,
  public.guild_battle_log,
  public.guild_boss_instances,
  public.guild_boss_participants,
  public.guild_boss_player_stats,
  public.guild_boss_reward_codes,
  public.guild_bosses,
  public.guild_chat_messages,
  public.guild_daily_quests,
  public.guild_join_requests,
  public.guild_level_thresholds,
  public.guild_members,
  public.guild_project_claims,
  public.guild_project_contributions,
  public.guild_project_defs,
  public.guild_projects,
  public.guild_ratings,
  public.guild_tech_contributor_attempts,
  public.guild_tech_levels,
  public.guild_tech_nodes,
  public.guild_tech_progress,
  public.guilds,
  public.idle_anticheat_flags,
  public.idle_anticheat_settings,
  public.idle_dragons,
  public.idle_dungeon_results,
  public.idle_economy_guard_state,
  public.idle_event_dragon_state,
  public.idle_game_config,
  public.idle_leaderboard_hidden_accounts,
  public.idle_player_meta,
  public.idle_player_runes,
  public.idle_player_state,
  public.idle_player_village_skins,
  public.idle_prestige_state,
  public.idle_skill_nodes,
  public.idle_stream_presence,
  public.idle_village_skins,
  public.player_activity_state,
  public.player_dragon_eggs,
  public.player_dragon_nests,
  public.player_dragons,
  public.player_epic_egg_claims,
  public.player_event_progress,
  public.player_event_reward_claims,
  public.player_expeditions,
  public.player_presence,
  public.raid_bosses,
  public.raid_instances,
  public.raid_participants,
  public.raid_player_stats,
  public.raid_reward_codes,
  public.special_events,
  public.village_building_levels,
  public.village_buildings,
  public.village_trade_log,
  public.village_trade_templates;


-- site_flags bleibt unberuehrt: eine einzige Zeile, darin auch der Schaf-Text
-- der Website. Die Spalten idle_maintenance* werden nur nicht mehr gelesen.

-- ---------------------------------------------------------------- 5. Changelog

insert into public.changelog_entries (entry_date, category, title, description)
values (
  '2026-11-30', 'change',
  'Das Idle Drachen Dorf macht Pause',
  'Wir haben das Idle Drachen Dorf vom Netz genommen. Die Server hätten uns weiter genauso viel gekostet, als würde das Dorf noch voll laufen – bei der aktuellen Spielerzahl ließ sich das nicht mehr günstiger machen. Alle Spielstände sind vollständig gesichert, nichts ist verloren. Danke für die tolle Zeit mit euch!'
);

commit;

-- ---------------------------------------------------------------- 6. Nachmessen
-- (Der SQL-Editor zeigt nur das letzte Ergebnis - deshalb alles in einer Abfrage.)

select pg_size_pretty(pg_database_size(current_database())) as datenbank_gesamt,
       c.relname as tabelle, pg_size_pretty(pg_total_relation_size(c.oid)) as groesse
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by pg_total_relation_size(c.oid) desc
limit 10;
