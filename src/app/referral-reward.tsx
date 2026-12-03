import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StatusBar,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { Gift, Trophy } from "lucide-react-native";
import { ScreenHeader } from "@/components/ScreenHeader";
import { EmptyState } from "@/components/EmptyState";
import { PrimaryButton } from "@/components/forms";
import { shadow } from "@/constants/shadows";
import { COLORS } from "@/constants/brand";
import { fmt } from "@/utils/format";
import { ReferralWheel } from "@/components/referrals/ReferralWheel";
import { RewardClaimFlow } from "@/components/referrals/RewardClaimFlow";
import { getApiError, referralsApi } from "@/api";
import type { ReferralCampaign, ReferralClaim } from "@/api";

export default function ReferralRewardScreen() {
  useRequireAuth();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [campaign, setCampaign] = useState<ReferralCampaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [spinError, setSpinError] = useState<string | null>(null);
  const [claim, setClaim] = useState<ReferralClaim | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const revealTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (revealTimer.current) clearTimeout(revealTimer.current);
    },
    [],
  );

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const data = await referralsApi.campaign(id);
      setCampaign(data);
      const existing = data.participation?.claim ?? null;
      if (existing) {
        setClaim(existing);
        setRevealed(existing.status !== "unlocked");
      }
      setLoadError(null);
    } catch (e) {
      setLoadError(getApiError(e));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const spin = async () => {
    if (!campaign?.participation) return;
    setSpinning(true);
    setSpinError(null);
    try {
      const result = await referralsApi.spin(campaign.participation.id);
      setClaim(result);
      setRevealed(false);
      if (revealTimer.current) clearTimeout(revealTimer.current);
      revealTimer.current = setTimeout(() => setRevealed(true), 4300);
    } catch (e) {
      setSpinError(getApiError(e));
    } finally {
      setSpinning(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50">
        <StatusBar barStyle="dark-content" />
        <ScreenHeader title="Your reward" />
        <View className="items-center justify-center pt-24">
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text className="font-manrope text-sm text-gray-400 mt-3">Loading reward…</Text>
        </View>
      </SafeAreaView>
    );
  }

  const participation = campaign?.participation ?? null;

  if (loadError || !campaign) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50">
        <StatusBar barStyle="dark-content" />
        <ScreenHeader title="Your reward" />
        <EmptyState Icon={Gift} title="Reward not found" subtitle={loadError ?? "We couldn't load this reward."} />
        <View className="px-5">
          <PrimaryButton title="Back to referrals" onPress={() => router.replace("/referrals" as any)} />
        </View>
      </SafeAreaView>
    );
  }

  if (!participation) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50">
        <StatusBar barStyle="dark-content" />
        <ScreenHeader title="Your reward" />
        <EmptyState
          Icon={Gift}
          title="Join this campaign first"
          subtitle="You need to join and qualify before claiming a reward."
        />
        <View className="px-5">
          <PrimaryButton
            title="View campaign"
            onPress={() => router.replace(`/referral-details?id=${campaign.id}` as any)}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (participation.status === "active") {
    return (
      <SafeAreaView className="flex-1 bg-gray-50">
        <StatusBar barStyle="dark-content" />
        <ScreenHeader title="Your reward" />
        <EmptyState
          Icon={Trophy}
          title="Not qualified yet"
          subtitle={`Refer ${participation.remaining_referrals} more friend${
            participation.remaining_referrals === 1 ? "" : "s"
          } to unlock the reward wheel.`}
        />
        <View className="px-5">
          <PrimaryButton
            title="View progress"
            onPress={() => router.replace(`/referral-details?id=${campaign.id}` as any)}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (participation.status === "cancelled") {
    return (
      <SafeAreaView className="flex-1 bg-gray-50">
        <StatusBar barStyle="dark-content" />
        <ScreenHeader title="Your reward" />
        <EmptyState
          Icon={Gift}
          title="Campaign left"
          subtitle="You left this campaign, so its reward is no longer available."
        />
        <View className="px-5">
          <PrimaryButton title="Back to referrals" onPress={() => router.replace("/referrals" as any)} />
        </View>
      </SafeAreaView>
    );
  }

  const wheelSegments =
    claim?.wheel && claim.wheel.length > 0 ? claim.wheel : campaign.reward_products;
  const resultIndex = claim?.segment_index ?? null;
  const alreadyAwarded = revealed && !!claim && claim.status !== "unlocked";

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Your reward" subtitle={campaign.name} />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="px-5 pt-4">
          <View className="rounded-2xl bg-white p-5" style={shadow.card}>
            {alreadyAwarded && claim?.won_product ? (
              <View className="flex-row items-center gap-4">
                {claim.won_product.image_url ? (
                  <Image
                    source={{ uri: claim.won_product.image_url }}
                    style={{ width: 64, height: 64, borderRadius: 14 }}
                    resizeMode="cover"
                  />
                ) : (
                  <View
                    className="items-center justify-center rounded-2xl"
                    style={{ width: 64, height: 64, backgroundColor: COLORS.primarySoft }}
                  >
                    <Trophy size={28} color={COLORS.primary} />
                  </View>
                )}
                <View className="flex-1 min-w-0">
                  <Text className="font-manrope text-[10px] tracking-widest text-gray-400 uppercase">
                    You won
                  </Text>
                  <Text className="text-base font-grotesk-extrabold text-gray-900 mt-0.5" numberOfLines={2}>
                    {claim.won_product.name}
                  </Text>
                  <Text className="font-manrope text-[11px] text-gray-400 mt-0.5">
                    Worth {fmt(claim.won_product.price)}
                  </Text>
                </View>
              </View>
            ) : (
              <Text className="font-manrope text-xs text-gray-500 text-center leading-5">
                Spin the wheel to reveal your reward. The result is chosen securely
                on our servers.
              </Text>
            )}

            {!alreadyAwarded && (
              <View className="mt-5">
                <ReferralWheel
                  wheel={wheelSegments}
                  spinning={spinning}
                  onSpin={spin}
                  resultIndex={resultIndex}
                />
              </View>
            )}
          </View>

          {!!spinError && (
            <Text className="font-manrope text-xs text-red-600 text-center mt-3">{spinError}</Text>
          )}

          {alreadyAwarded && claim && claim.status !== "cancelled" && (
            <View className="mt-4">
              <RewardClaimFlow claim={claim} />
            </View>
          )}

          {alreadyAwarded && claim?.status === "cancelled" && (
            <View className="mt-4 rounded-2xl bg-white p-5 items-center" style={shadow.card}>
              <Text className="font-manrope text-xs text-gray-500 text-center">
                This reward can no longer be claimed. Please contact support if you
                believe this is a mistake.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
