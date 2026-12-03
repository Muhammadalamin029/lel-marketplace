import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Gift, Info, Share2, Sparkles, Users } from "lucide-react-native";
import { ScreenHeader } from "@/components/ScreenHeader";
import { EmptyState } from "@/components/EmptyState";
import { shadow } from "@/constants/shadows";
import { COLORS } from "@/constants/brand";
import { ReferralCampaignCard } from "@/components/referrals/ReferralCampaignCard";
import { ReferralProgress } from "@/components/referrals/ReferralProgress";
import { SharePanel } from "@/components/referrals/SharePanel";
import { referralsApi } from "@/api";
import type { ReferralCampaign, ReferralParticipation } from "@/api";

const MY_STATUS: Record<string, { label: string; bg: string; color: string }> = {
  active: { label: "In progress", bg: "#eff6ff", color: "#1d4ed8" },
  qualified: { label: "Qualified", bg: "#ecfdf3", color: "#15803d" },
  rewarded: { label: "Rewarded", bg: "#f5f3ff", color: "#6d28d9" },
  cancelled: { label: "Left", bg: "#f3f4f6", color: "#4b5563" },
};

export default function ReferralsScreen() {
  useRequireAuth();
  const router = useRouter();

  const [campaigns, setCampaigns] = useState<ReferralCampaign[]>([]);
  const [mine, setMine] = useState<ReferralParticipation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [campaignList, myList] = await Promise.all([
        referralsApi.campaigns(),
        referralsApi.mine(),
      ]);
      setCampaigns(campaignList);
      setMine(myList);
      setError(null);
    } catch (e: any) {
      setError(e?.message ?? "Could not load referral campaigns");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const openCampaign = (id: string) => {
    router.push(`/referral-details?id=${id}` as any);
  };

  const openReward = (id: string) => {
    router.push(`/referral-reward?id=${id}` as any);
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Refer & Earn" subtitle="Invite friends, unlock rewards" />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        <View className="px-5 pt-4">
          {/* Hero */}
          <View
            className="rounded-3xl p-5 overflow-hidden"
            style={{ backgroundColor: COLORS.primary }}
          >
            <View
              style={{
                position: "absolute",
                width: 160,
                height: 160,
                borderRadius: 80,
                backgroundColor: "rgba(255,255,255,0.12)",
                top: -55,
                right: -35,
              }}
            />
            <View
              style={{
                position: "absolute",
                width: 90,
                height: 90,
                borderRadius: 45,
                backgroundColor: "rgba(255,255,255,0.1)",
                bottom: -30,
                left: -20,
              }}
            />
            <View className="flex-row items-center gap-2">
              <View className="w-10 h-10 rounded-2xl bg-white/20 items-center justify-center">
                <Gift size={19} color="#fff" />
              </View>
              <Text className="text-white font-grotesk-extrabold text-base flex-1">
                Share your link. Win rewards.
              </Text>
            </View>
            <Text className="font-manrope text-xs text-white/85 mt-3 leading-5">
              Invite friends to LEL Store. Once they sign up and verify their
              email, your referrals count toward a free reward.
            </Text>

            <View className="flex-row gap-2 mt-4">
              {[
                { icon: Share2, label: "Share link" },
                { icon: Users, label: "Friend verifies" },
                { icon: Sparkles, label: "Spin & win" },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <View
                    key={step.label}
                    className="flex-1 rounded-xl px-2 py-2.5 items-center"
                    style={{ backgroundColor: "rgba(255,255,255,0.14)" }}
                  >
                    <Icon size={14} color="#fff" />
                    <Text className="font-grotesk-semibold text-[9px] text-white mt-1 text-center">
                      {step.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {loading ? (
            <View className="items-center justify-center pt-16">
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text className="font-manrope text-sm text-gray-400 mt-3">
                Loading campaigns…
              </Text>
            </View>
          ) : error ? (
            <EmptyState Icon={Gift} title="Could not load referrals" subtitle={error} />
          ) : (
            <>
              {mine.length > 0 && (
                <View className="mt-7">
                  <Text className="text-[11px] font-grotesk-bold text-gray-400 tracking-widest mb-3">
                    YOUR CAMPAIGNS
                  </Text>
                  <View className="gap-3">
                    {mine.map((participation) => {
                      const meta =
                        MY_STATUS[participation.status] ?? MY_STATUS.active;
                      const qualified =
                        participation.status === "qualified" ||
                        participation.status === "rewarded";
                      return (
                        <View
                          key={participation.id}
                          className="rounded-2xl bg-white p-5"
                          style={shadow.card}
                        >
                          <View className="flex-row items-start gap-2">
                            <TouchableOpacity
                              className="flex-1"
                              activeOpacity={0.8}
                              onPress={() => openCampaign(participation.campaign_id)}
                            >
                              <Text className="text-sm font-grotesk-bold text-gray-900">
                                {participation.campaign.name}
                              </Text>
                              <Text className="font-manrope text-[11px] text-gray-400 mt-0.5">
                                Joined{" "}
                                {participation.created_at
                                  ? new Date(participation.created_at).toLocaleDateString("en-NG", {
                                      month: "short",
                                      day: "numeric",
                                    })
                                  : "recently"}
                              </Text>
                            </TouchableOpacity>
                            <View
                              className="rounded-full px-2.5 py-1"
                              style={{ backgroundColor: meta.bg }}
                            >
                              <Text
                                className="font-grotesk-semibold text-[10px]"
                                style={{ color: meta.color }}
                              >
                                {meta.label}
                              </Text>
                            </View>
                          </View>

                          <View className="mt-4">
                            <ReferralProgress participation={participation} />
                          </View>

                          {qualified ? (
                            <TouchableOpacity
                              onPress={() => openReward(participation.campaign_id)}
                              activeOpacity={0.88}
                              className="mt-4 rounded-xl py-3.5 flex-row items-center justify-center gap-2"
                              style={{ backgroundColor: COLORS.primary }}
                            >
                              <Gift size={15} color="#fff" />
                              <Text className="text-white text-sm font-grotesk-bold">
                                {participation.claim
                                  ? "Continue to your reward"
                                  : "Claim your reward"}
                              </Text>
                            </TouchableOpacity>
                          ) : (
                            <View className="mt-4">
                              <SharePanel
                                referralCode={participation.referral_code}
                                compact
                              />
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                </View>
              )}

              <View className="mt-7">
                <Text className="text-[11px] font-grotesk-bold text-gray-400 tracking-widest mb-3">
                  AVAILABLE CAMPAIGNS
                </Text>
                {mine.length > 0 && (
                  <View className="flex-row items-start gap-2 rounded-xl bg-blue-50 p-3 mb-3">
                    <Info size={13} color="#1d4ed8" style={{ marginTop: 1 }} />
                    <Text className="font-manrope text-[11px] text-blue-700 flex-1">
                      You can join one campaign at a time. Leave your current
                      campaign to switch.
                    </Text>
                  </View>
                )}
                {campaigns.length === 0 ? (
                  <EmptyState
                    Icon={Users}
                    title="No active campaigns"
                    subtitle="Check back soon for new referral campaigns."
                  />
                ) : (
                  <View className="gap-3">
                    {campaigns.map((campaign) => (
                      <ReferralCampaignCard
                        key={campaign.id}
                        campaign={campaign}
                        onPress={() => openCampaign(campaign.id)}
                      />
                    ))}
                  </View>
                )}
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
