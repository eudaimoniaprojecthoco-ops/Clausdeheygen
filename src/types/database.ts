export type CompetitionStatus = "upcoming" | "active" | "completed";
export type RoundPhase = "qualifiers" | "heats" | "semifinals" | "finals" | "bonus";
export type ContestantStatus = "pending" | "approved" | "rejected" | "active" | "eliminated" | "winner";
export type VoteType = "standard" | "power";
export type TransactionType = "bonus" | "purchase" | "vote_spend" | "refund" | "admin_adjust";
export type PurchaseStatus = "pending" | "completed" | "failed" | "refunded";

export interface Profile {
  id: string;
  username: string | null;
  display_name: string | null;
  country: string | null;
  avatar_url: string | null;
  role: "user" | "admin";
  created_at: string;
}

export interface Wallet {
  user_id: string;
  balance: number;
  updated_at: string;
}

export interface WalletTransaction {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  balance_after: number;
  reference_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface Competition {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  status: CompetitionStatus;
  trailer_url: string | null;
  banner_url: string | null;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
}

export interface Round {
  id: string;
  competition_id: string;
  name: string;
  phase: RoundPhase;
  sort_order: number;
  status: CompetitionStatus;
  vote_cost: number;
  power_vote_multiplier: number;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
}

export interface Contestant {
  id: string;
  competition_id: string;
  user_id: string | null;
  submitted_by: string | null;
  name: string;
  bio: string | null;
  country: string | null;
  talent_description: string | null;
  photo_url: string | null;
  video_url: string | null;
  status: ContestantStatus;
  created_at: string;
}

export interface RoundContestant {
  id: string;
  round_id: string;
  contestant_id: string;
  votes_count: number;
  credits_total: number;
  rank: number | null;
  advanced: boolean;
  eliminated: boolean;
}

export interface Vote {
  id: string;
  round_id: string;
  contestant_id: string;
  voter_id: string;
  vote_type: VoteType;
  credits_spent: number;
  created_at: string;
}

export interface CreditPackage {
  id: string;
  name: string;
  credits: number;
  price_cents: number;
  stripe_price_id: string;
  active: boolean;
  sort_order: number;
}

export interface Purchase {
  id: string;
  user_id: string;
  package_id: string | null;
  stripe_session_id: string;
  stripe_payment_intent: string | null;
  credits_awarded: number;
  amount_cents: number;
  currency: string;
  status: PurchaseStatus;
  created_at: string;
}

export interface LeaderboardRow {
  contestant_id: string;
  name: string;
  country: string | null;
  photo_url: string | null;
  votes_count: number;
  credits_total: number;
  rank: number;
  eliminated: boolean;
}

export interface CastVoteResult {
  vote_id: string;
  credits_spent: number;
  balance: number;
  votes_count: number;
  credits_total: number;
}
