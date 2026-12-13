// Minimal hand-written Database types for the tables and RPCs used by the app.
// Keeping these checked in means the project type-checks without a Supabase
// codegen step. If a migration changes a column, update this file too.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type MealType = "breakfast" | "lunch" | "dinner" | "snack" | "kanji" | "other";
export type Verification = "community_list" | "verified";
export type RuleKind =
  | "daily"
  | "weekly"
  | "monthly_date"
  | "monthly_nth_weekday"
  | "malayalam_date"
  | "nakshathra";
export type SeasonKind = "karkidakam" | "mandalakalam" | "navaratri";
export type SubmissionKind = "new_spot" | "edit_spot" | "new_event";
export type SubmissionStatus = "pending" | "approved" | "rejected";

export type SpotRow = {
  id: string;
  slug: string;
  name_ml: string;
  name_en: string | null;
  name_en_is_auto: boolean;
  district: string;
  town: string | null;
  location: unknown;
  location_source: string | null;
  address_ml: string | null;
  address_en: string | null;
  phone: string | null;
  maps_url: string | null;
  description_ml: string | null;
  description_en: string | null;
  photo_path: string | null;
  verification: Verification;
  verified_at: string | null;
  source_note: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ScheduleRow = {
  id: string;
  spot_id: string;
  kind: RuleKind;
  days_of_week: number[] | null;
  nth: number | null;
  day_of_month: number | null;
  ml_day: number | null;
  nakshathra: string | null;
  season: SeasonKind | null;
  start_time: string;
  end_time: string;
  time_is_approx: boolean;
  meal: MealType;
  note_ml: string | null;
  note_en: string | null;
  valid_from: string | null;
  valid_until: string | null;
};

export type EventRow = {
  id: string;
  spot_id: string;
  title_ml: string | null;
  title_en: string | null;
  starts_at: string;
  ends_at: string;
  daily_start: string | null;
  daily_end: string | null;
  meal: MealType;
  is_closure: boolean;
  note_ml: string | null;
  note_en: string | null;
};

export type CalendarDayRow = {
  day: string;
  ml_year: number;
  ml_month: number;
  ml_day: number;
  nakshathra: string;
  tithi: number;
  paksha: string;
  is_mandalakalam: boolean;
  is_navaratri: boolean;
};

export type SubmissionRow = {
  id: string;
  kind: SubmissionKind;
  target_spot_id: string | null;
  payload: Json;
  photo_path: string | null;
  submitted_by: string;
  status: SubmissionStatus;
  reviewer_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type NearbySpotRow = {
  id: string;
  slug: string;
  name_ml: string;
  name_en: string | null;
  district: string;
  town: string | null;
  lat: number;
  lng: number;
  distance_m: number;
  verification: Verification;
  status: "open_now" | "later_today" | "upcoming";
  next_start: string;
  next_end: string;
  meal: MealType;
  time_is_approx: boolean;
  location_source: string | null;
  maps_url: string | null;
};

export type SpotStatusRow = {
  spot_id: string;
  status: "open_now" | "later_today" | "upcoming";
  next_start: string;
  next_end: string;
  meal: MealType;
  time_is_approx: boolean;
};

export type Database = {
  public: {
    Tables: {
      spots: {
        Row: SpotRow;
        Insert: Partial<SpotRow> & {
          slug: string;
          name_ml: string;
          district: string;
        };
        Update: Partial<SpotRow>;
        Relationships: [];
      };
      schedules: {
        Row: ScheduleRow;
        Insert: Omit<ScheduleRow, "id"> & { id?: string };
        Update: Partial<ScheduleRow>;
        Relationships: [];
      };
      events: {
        Row: EventRow;
        Insert: Omit<EventRow, "id"> & { id?: string };
        Update: Partial<EventRow>;
        Relationships: [];
      };
      calendar_days: {
        Row: CalendarDayRow;
        Insert: CalendarDayRow;
        Update: Partial<CalendarDayRow>;
        Relationships: [];
      };
      submissions: {
        Row: SubmissionRow;
        Insert: Omit<SubmissionRow, "id" | "created_at" | "status" | "reviewer_note" | "reviewed_by" | "reviewed_at"> & {
          id?: string;
          status?: SubmissionStatus;
        };
        Update: Partial<SubmissionRow>;
        Relationships: [];
      };
      admins: {
        Row: { user_id: string };
        Insert: { user_id: string };
        Update: { user_id?: string };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: { Args: Record<string, never>; Returns: boolean };
      nearby_spots: {
        Args: {
          lat: number;
          lng: number;
          radius_m?: number;
          at_time?: string;
          max_results?: number;
        };
        Returns: NearbySpotRow[];
      };
      spot_statuses: {
        Args: { p_spot_ids: string[]; at_time?: string };
        Returns: SpotStatusRow[];
      };
      approve_submission: { Args: { submission_id: string }; Returns: string };
      reject_submission: { Args: { submission_id: string; note: string }; Returns: undefined };
      public_spots: {
        Args: { p_district?: string | null };
        Returns: {
          id: string;
          slug: string;
          name_ml: string;
          name_en: string | null;
          district: string;
          town: string | null;
          lat: number | null;
          lng: number | null;
          verification: Verification;
          photo_path: string | null;
          maps_url: string | null;
          location_source: string | null;
        }[];
      };
      admin_spot_location: {
        Args: { p_spot_id: string };
        Returns: { lat: number | null; lng: number | null; location_source: string | null }[];
      };
      admin_spot_rows: {
        Args: {
          p_search?: string | null;
          p_district?: string | null;
          p_verification?: string | null;
          p_pin?: string | null;
        };
        Returns: {
          id: string;
          slug: string;
          name_ml: string;
          name_en: string | null;
          district: string;
          town: string | null;
          lat: number | null;
          lng: number | null;
          verification: Verification;
          is_active: boolean;
          location_source: string | null;
          photo_path: string | null;
          updated_at: string;
        }[];
      };
      set_spot_location: {
        Args: { p_spot_id: string; p_lat: number; p_lng: number };
        Returns: undefined;
      };
      serving_calendar: {
        Args: { p_from: string; p_to: string };
        Returns: {
          day: string;
          ml_month: number;
          ml_day: number;
          nakshathra: string;
          spot_id: string | null;
          slug: string | null;
          name_ml: string | null;
          name_en: string | null;
          district: string | null;
          town: string | null;
          lat: number | null;
          lng: number | null;
          verification: Verification | null;
          location_source: string | null;
          maps_url: string | null;
        }[];
      };
    };
    Enums: {
      meal_type: MealType;
      verification: Verification;
      rule_kind: RuleKind;
      season_kind: SeasonKind;
      submission_kind: SubmissionKind;
      submission_status: SubmissionStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};
