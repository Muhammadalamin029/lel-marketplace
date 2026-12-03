import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import {
  CalendarClock,
  CheckCircle2,
  Gift,
  Info,
  LogOut,
  ShieldCheck,
  Truck,
  Users,
} from "lucide-react-native";
import { ScreenHeader } from "@/components/ScreenHeader";
import { EmptyState } from "@/components/EmptyState";
import { PrimaryButton } from "@/components/forms";
import { shadow } from "@/constants/shadows";
import { COLORS } from "@/constants/brand";
import { fmt, formatDate } from "@/utils/format";
import { ReferralProgress } from "@/components/referrals/ReferralProgress";
import { SharePanel } from "@/components/referrals/SharePanel";
import { getApiError, referralsApi } from "@/api";
import type { ReferralCampaign } from "@/api";
import { useAuthStore } from "@/store/authStore";

const STATUS_META: Record<string, { label: string; bg: string; color: string }> = {
  active: { label: "Active", bg: "#ecfdf3", color: "#15803d" },
  scheduled: { label: "Starts soon", bg: "#fffbeb", color: "#b45309" },
  completed: { label: "Ended", bg: "#f3f4f6", color: "#4b5563" },
  inactive: { label: "Paused", bg: "#f3f4f6", color: "#4b5563" },
};

export default function ReferralDetailsScreen() {
  useRequireAuth();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const emailVerified = useAuthStore((s) => s.user?.email_verified ?? false);

  const [campaign, setCampaign] = useState<ReferralCampaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [activeElsewhere, setActiveElsewhere] = useState<{
    id: string;
    name: string;
    canLeave: boolean;
  } | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const [data, myList] = await Promise.all([
        referralsApi.campaign(id),
        referralsApi.mine().catch(() => []),
      ]);
      setCampaign(data);
      const other = myList.find((p) => p.campaign_id !== data.id);
      setActiveElsewhere(
        other
          ? {
              id: other.campaign_id,
              name: other.campaign.name,
              canLeave: other.status === "active",
            }
          : null,
      );
      setError(null);
    } catch (e) {
      setError(getApiError(e));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const join = async () => {
    if (!campaign) return;
    setJoining(true);
    try {
      await referralsApi.join(campaign.id);
      await load();
    } catch (e) {
      Alert.alert("Could not join", getApiError(e));
    } finally {
      setJoining(false);
    }
  };

  const confirmLeave = () => {
    Alert.alert(
      "Leave this campaign?",
      "Your referral link will stop working and your progress will be lost. You won't be able to join this campaign again.",
      [
        { text: "Keep campaign", style: "cancel" },
        {
          text: "Leave campaign",
          style: "destructive",
          onPress: async () => {
            if (!campaign) return;
            setLeaving(true);
            try {
              await referralsApi.leave(campaign.id);
              await load();
            } catch (e) {
              Alert.alert("Could not leave", getApiError(e));
            } finally {
              setLeaving(false);
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50">
        <StatusBar barStyle="dark-content" />
        <ScreenHeader title="Campaign" />
        <View className="items-center justify-center pt-24">
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text className="font-manrope text-sm text-gray-400 mt-3">
            Loading campaign…
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !campaign) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50">
        <StatusBar barStyle="dark-content" />
        <ScreenHeader title="Campaign" />
        <EmptyState
          Icon={Gift}
          title="Campaign not found"
          subtitle={error ?? "This campaign may have ended or been removed."}
        />
        <View className="px-5">
          <PrimaryButton title="Back to referrals" onPress={() => router.replace("/referrals" as any)} />
        </View>
      </SafeAreaView>
    );
  }

  const participation = campaign.participation ?? null;
  const cancelled = participation?.status === "cancelled";
  const qualified =
    participation?.status === "qualified" || participation?.status === "rewarded";
  const meta = STATUS_META[campaign.status] ?? STATUS_META.inactive;

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Campaign" subtitle={campaign.name} />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="px-5 pt-4">
          {/* Summary */}
          <View className="rounded-2xl bg-white p-5" style={shadow.card}>
            <View className="flex-row items-start gap-2">
              <Text className="flex-1 text-lg font-grotesk-extrabold text-gray-900">
                {campaign.name}
              </Text>
              <View className="rounded-full px-2.5 py-1" style={{ backgroundColor: meta.bg }}>
                <Text className="font-grotesk-semibold text-[10px]" style={{ color: meta.color }}>
                  {meta.label}
                </Text>
              </View>
            </View>
            {!!campaign.description && (
              <Text className="font-manrope text-xs text-gray-500 mt-2 leading-5">
                {campaign.description}
              </Text>
            )}

            <View className="flex-row flex-wrap gap-x-5 gap-y-2 mt-4">
              <View className="flex-row items-center gap-1.5">
                <Users size={13} color="#9ca3af" />
                <Text className="font-manrope text-[11px] text-gray-500">
                  Refer {campaign.required_referrals}{" "}
                  {campaign.required_referrals === 1 ? "friend" : "friends"}
                </Text>
              </View>
              {!!campaign.end_at && (
                <View className="flex-row items-center gap-1.5">
                  <CalendarClock size={13} color="#9ca3af" />
                  <Text className="font-manrope text-[11px] text-gray-500">
                    Ends {formatDate(campaign.end_at)}
                  </Text>
                </View>
              )}
              <View className="flex-row items-center gap-1.5">
                <Truck size={13} color="#9ca3af" />
                <Text className="font-manrope text-[11px] text-gray-500">
                  {campaign.customer_pays_delivery ? "You pay delivery" : "Free delivery"}
                </Text>
              </View>
            </View>
          </View>

          {/* Rewards */}
          <Text className="text-[11px] font-grotesk-bold text-gray-400 tracking-widest mt-6 mb-3">
            REWARDS
          </Text>
          <View className="gap-2">
            {campaign.reward_products.map((product) => (
              <View
                key={product.product_id}
                className="flex-row items-center gap-3 rounded-2xl bg-white p-3"
                style={shadow.card}
              >
                {product.image_url ? (
                  <Image
                    source={{ uri: product.image_url }}
                    style={{ width: 56, height: 56, borderRadius: 12 }}
                    resizeMode="cover"
                  />
                ) : (
                  <View
                    className="items-center justify-center rounded-xl"
                    style={{ width: 56, height: 56, backgroundColor: COLORS.primarySoft }}
                  >
                    <Gift size={22} color={COLORS.primary} />
                  </View>
                )}
                <View className="flex-1 min-w-0">
                  <Text className="text-xs font-grotesk-bold text-gray-900" numberOfLines={2}>
                    {product.name}
                  </Text>
                  <Text className="font-manrope text-[11px] text-gray-400 mt-0.5">
                    Worth {fmt(product.price)}
                  </Text>
                </View>
                {!product.available && (
                  <Text className="font-manrope text-[10px] text-gray-400">Unavailable</Text>
                )}
              </View>
            ))}
          </View>

          {!participation ? (
            <View className="mt-6 rounded-2xl bg-white p-5 items-center" style={shadow.card}>
              <View
                className="w-14 h-14 rounded-full items-center justify-center"
                style={{ backgroundColor: COLORS.primarySoft }}
              >
                <Gift size={26} color={COLORS.primary} />
              </View>
              <Text className="font-manrope text-xs text-gray-500 text-center mt-3 leading-5">
                Refer {campaign.required_referrals}{" "}
                {campaign.required_referrals === 1 ? "friend" : "friends"} to spin the
                wheel and win one of these rewards.
              </Text>

              {!emailVerified && (
                <View className="flex-row items-start gap-2 rounded-xl bg-amber-50 p-3 mt-4 w-full">
                  <ShieldCheck size={14} color="#b45309" style={{ marginTop: 1 }} />
                  <Text className="font-manrope text-[11px] text-amber-700 flex-1">
                    Verify your email address before joining a campaign.
                  </Text>
                </View>
              )}

              {!!activeElsewhere && (
                <View className="flex-row items-start gap-2 rounded-xl bg-blue-50 p-3 mt-4 w-full">
                  <Info size={14} color="#1d4ed8" style={{ marginTop: 1 }} />
                  <Text className="font-manrope text-[11px] text-blue-700 flex-1">
                    {activeElsewhere.canLeave
                      ? `You're already in ${activeElsewhere.name}. Leave it before joining another campaign.`
                      : `You're already participating in ${activeElsewhere.name}.`}
                  </Text>
                </View>
              )}

              <View className="w-full mt-4">
                <PrimaryButton
                  title={joining ? "Joining…" : "Join this campaign"}
                  onPress={join}
                  disabled={
                    campaign.status !== "active" || !emailVerified || !!activeElsewhere
                  }
                  busy={joining}
                />
              </View>
              {campaign.status !== "active" && (
                <Text className="font-manrope text-[10px] text-gray-400 text-center mt-2">
                  This campaign is no longer accepting new participants.
                </Text>
              )}
            </View>
          ) : cancelled ? (
            <View className="mt-6 rounded-2xl bg-white p-5 items-center" style={shadow.card}>
              <View className="w-14 h-14 rounded-full bg-gray-100 items-center justify-center">
                <LogOut size={24} color="#6b7280" />
              </View>
              <Text className="text-sm font-grotesk-bold text-gray-900 mt-3">
                You left this campaign
              </Text>
              <Text className="font-manrope text-[11px] text-gray-500 text-center mt-1 leading-5">
                You can join another campaign, but this one can't be re-joined.
              </Text>
            </View>
          ) : (
            <View className="mt-6 gap-4">
              <View className="rounded-2xl bg-white p-5" style={shadow.card}>
                <ReferralProgress participation={participation} />
              </View>

              {qualified && (
                <TouchableOpacity
                  onPress={() =>
                    router.push(`/referral-reward?id=${campaign.id}` as any)
                  }
                  activeOpacity={0.88}
                  className="rounded-xl py-4 flex-row items-center justify-center gap-2"
                  style={{ backgroundColor: COLORS.primary }}
                >
                  <Gift size={16} color="#fff" />
                  <Text className="text-white text-sm font-grotesk-bold">
                    {participation.claim && participation.claim.status !== "unlocked"
                      ? "Continue to your reward"
                      : "Spin the wheel"}
                  </Text>
                </TouchableOpacity>
              )}

              <SharePanel referralCode={participation.referral_code} />

              {participation.status === "active" && (
                <TouchableOpacity
                  onPress={confirmLeave}
                  disabled={leaving}
                  activeOpacity={0.85}
                  className="rounded-xl border border-red-200 py-3.5 flex-row items-center justify-center gap-2"
                >
                  {leaving ? (
                    <ActivityIndicator size="small" color={COLORS.danger} />
                  ) : (
                    <LogOut size={15} color={COLORS.danger} />
                  )}
                  <Text className="text-sm font-grotesk-bold" style={{ color: COLORS.danger }}>
                    Leave campaign
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Rules */}
          <View className="mt-6 rounded-2xl bg-white p-5" style={shadow.card}>
            <Text className="text-xs font-grotesk-bold text-gray-900">How it works</Text>
            {[
              "Share your unique link with friends who don't have an account.",
              "Each friend must sign up and verify their email to count.",
              "Existing users, self-referrals and duplicate devices don't count.",
              "Qualify to spin the wheel — the winner is picked securely by our server.",
            ].map((line) => (
              <View key={line} className="flex-row items-start gap-2 mt-2.5">
                <CheckCircle2 size={13} color={COLORS.success} style={{ marginTop: 1 }} />
                <Text className="font-manrope text-[11px] text-gray-500 flex-1 leading-4">
                  {line}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
