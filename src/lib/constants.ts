export const SITE_NAME = "Arena of Talent";

export const SIGNUP_BONUS_CREDITS = 50; // kept in sync with handle_new_user() in supabase/migrations/0002_functions.sql

export const VOTE_RATE_LIMITS = {
  maxPerHour: 60,
  maxPerDay: 300,
}; // kept in sync with cast_vote() in supabase/migrations/0002_functions.sql
