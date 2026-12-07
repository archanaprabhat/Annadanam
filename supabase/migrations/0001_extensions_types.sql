-- Extensions and enum types for the Free Food Finder schema.
-- PostGIS supplies the geography(Point) column and the ST_DWithin index.
create extension if not exists postgis;
create extension if not exists pgcrypto;

create type spot_type as enum ('temple','church','mosque','gurudwara','ashram','ngo','community_kitchen','other');
create type meal_type as enum ('breakfast','lunch','dinner','snack','kanji','other');
create type verification as enum ('community_list','verified');
create type rule_kind as enum ('daily','weekly','monthly_date','monthly_nth_weekday','malayalam_date','nakshathra','tithi');
create type season_kind as enum ('karkidakam','mandalakalam','navaratri');
create type submission_kind as enum ('new_spot','edit_spot','new_event');
create type submission_status as enum ('pending','approved','rejected');
