import { api, unwrapData, unwrapList } from "./client";

export type ReferralCampaignStatus =
  | "scheduled"
  | "active"
  | "completed"
  | "inactive";

export type ReferralParticipationStatus =
  | "active"
  | "qualified"
  | "rewarded"
  | "cancelled";

export type ReferralClaimStatus =
  | "unlocked"
  | "awarded"
  | "order_created"
  | "fulfilled"
  | "cancelled";

export interface ReferralRewardProduct {
  product_id: string;
  name: string;
  price: number;
  image_url: string | null;
  stock_quantity: number;
  status: string;
  display_order: number;
  available: boolean;
}

export interface ReferralOrderSummary {
  id: string;
  status: string;
  total_amount: number;
  delivery_fee: number;
  delivery_address_id: string | null;
  created_at: string | null;
}

export interface ReferralClaim {
  id: string;
  participation_id: string;
  campaign_id: string;
  status: ReferralClaimStatus;
  won_product: ReferralRewardProduct | null;
  wheel: ReferralRewardProduct[];
  segment_index: number | null;
  awarded_at: string | null;
  customer_pays_delivery: boolean;
  order: ReferralOrderSummary | null;
  payment_required: boolean;
  participation_status: string;
}

export interface ReferralEntry {
  id: string;
  email: string;
  status: "pending" | "confirmed" | "rejected" | "expired";
  rejection_reason: string | null;
  registered_at: string | null;
  confirmed_at: string | null;
}

export interface ReferralCampaign {
  id: string;
  name: string;
  description: string | null;
  required_referrals: number;
  start_at: string | null;
  end_at: string | null;
  is_active: boolean;
  status: ReferralCampaignStatus;
  customer_pays_delivery: boolean;
  terms_locked: boolean;
  terms_locked_at: string | null;
  max_credited_referrals_per_device: number;
  reward_products: ReferralRewardProduct[];
  joined?: boolean;
  participation?: ReferralParticipation | null;
}

export interface ReferralParticipation {
  id: string;
  campaign_id: string;
  campaign: ReferralCampaign;
  referral_code: string;
  status: ReferralParticipationStatus;
  qualified_at: string | null;
  created_at: string | null;
  confirmed_referrals: number;
  required_referrals: number;
  remaining_referrals: number;
  referrals: ReferralEntry[];
  claim: ReferralClaim | null;
}

export interface ReferralValidation {
  campaign_id: string;
  campaign_name: string;
  required_referrals: number;
  referrer_name: string | null;
  ends_at: string | null;
}

export interface ReferralClaimOrderResult {
  claim: ReferralClaim;
  order: ReferralOrderSummary;
}

export const referralsApi = {
  async validate(code: string): Promise<ReferralValidation> {
    const { data } = await api.get(
      `/referrals/validate/${encodeURIComponent(code.trim().toUpperCase())}`,
    );
    return unwrapData<ReferralValidation>(data);
  },

  async campaigns(): Promise<ReferralCampaign[]> {
    const { data } = await api.get("/referrals/campaigns");
    return unwrapList<ReferralCampaign>(data);
  },

  async campaign(id: string): Promise<ReferralCampaign> {
    const { data } = await api.get(`/referrals/campaigns/${id}`);
    return unwrapData<ReferralCampaign>(data);
  },

  async join(campaignId: string): Promise<ReferralParticipation> {
    const { data } = await api.post(`/referrals/campaigns/${campaignId}/join`);
    return unwrapData<ReferralParticipation>(data);
  },

  async leave(campaignId: string): Promise<ReferralParticipation> {
    const { data } = await api.post(`/referrals/campaigns/${campaignId}/leave`);
    return unwrapData<ReferralParticipation>(data);
  },

  async mine(): Promise<ReferralParticipation[]> {
    const { data } = await api.get("/referrals/me");
    return unwrapList<ReferralParticipation>(data);
  },

  async participation(id: string): Promise<ReferralParticipation> {
    const { data } = await api.get(`/referrals/participations/${id}`);
    return unwrapData<ReferralParticipation>(data);
  },

  async spin(participationId: string): Promise<ReferralClaim> {
    const { data } = await api.post(
      `/referrals/participations/${participationId}/spin`,
    );
    return unwrapData<ReferralClaim>(data);
  },

  async claim(id: string): Promise<ReferralClaim> {
    const { data } = await api.get(`/referrals/claims/${id}`);
    return unwrapData<ReferralClaim>(data);
  },

  async deliveryQuote(
    claimId: string,
    addressId: string,
  ): Promise<{ delivery_fee: number; customer_pays_delivery: boolean }> {
    const { data } = await api.get(
      `/referrals/claims/${claimId}/delivery-quote`,
      { params: { address_id: addressId } },
    );
    return unwrapData<{ delivery_fee: number; customer_pays_delivery: boolean }>(
      data,
    );
  },

  async createRewardOrder(
    claimId: string,
    addressId: string,
  ): Promise<ReferralClaimOrderResult> {
    const { data } = await api.post(`/referrals/claims/${claimId}/order`, {
      address_id: addressId,
    });
    return unwrapData<ReferralClaimOrderResult>(data);
  },
};
