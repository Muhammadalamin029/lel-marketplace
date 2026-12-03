import { Image, Text, TouchableOpacity, View } from "react-native";
import { CalendarClock, ChevronRight, Gift, Users } from "lucide-react-native";
import { COLORS } from "@/constants/brand";
import { shadow } from "@/constants/shadows";
import { fmt, formatDate } from "@/utils/format";
import type { ReferralCampaign } from "@/api";

const STATUS_META: Record<string, { label: string; bg: string; color: string }> = {
  active: { label: "Active", bg: "#ecfdf3", color: "#15803d" },
  scheduled: { label: "Starts soon", bg: "#fffbeb", color: "#b45309" },
  completed: { label: "Ended", bg: "#f3f4f6", color: "#4b5563" },
  inactive: { label: "Paused", bg: "#f3f4f6", color: "#4b5563" },
};

export function ReferralCampaignCard({
  campaign,
  onPress,
}: {
  campaign: ReferralCampaign;
  onPress: () => void;
}) {
  const meta = STATUS_META[campaign.status] ?? STATUS_META.inactive;
  const firstReward = campaign.reward_products[0];

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.9}
      className="rounded-2xl bg-white overflow-hidden"
      style={shadow.card}
    >
      <View className="flex-row">
        <View
          className="items-center justify-center"
          style={{ width: 96, backgroundColor: COLORS.peach }}
        >
          {firstReward?.image_url ? (
            <Image
              source={{ uri: firstReward.image_url }}
              style={{ width: 96, height: 96 }}
              resizeMode="cover"
            />
          ) : (
            <Gift size={30} color={COLORS.primary} />
          )}
        </View>

        <View className="flex-1 p-4">
          <View className="flex-row items-start gap-2">
            <Text className="flex-1 text-sm font-grotesk-bold text-gray-900" numberOfLines={2}>
              {campaign.name}
            </Text>
            <View
              className="rounded-full px-2 py-0.5"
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

          {!!campaign.description && (
            <Text
              className="font-manrope text-[11px] text-gray-500 mt-1"
              numberOfLines={2}
            >
              {campaign.description}
            </Text>
          )}

          <View className="flex-row flex-wrap items-center gap-x-4 gap-y-1 mt-2.5">
            <View className="flex-row items-center gap-1">
              <Users size={11} color="#9ca3af" />
              <Text className="font-manrope text-[10px] text-gray-500">
                Refer {campaign.required_referrals}{" "}
                {campaign.required_referrals === 1 ? "friend" : "friends"}
              </Text>
            </View>
            {!!campaign.end_at && (
              <View className="flex-row items-center gap-1">
                <CalendarClock size={11} color="#9ca3af" />
                <Text className="font-manrope text-[10px] text-gray-500">
                  Ends {formatDate(campaign.end_at)}
                </Text>
              </View>
            )}
          </View>

          <View className="flex-row items-center justify-between mt-3">
            <Text className="font-manrope text-[11px] text-gray-400 flex-1" numberOfLines={1}>
              {firstReward
                ? `Reward from ${fmt(firstReward.price)}`
                : `${campaign.reward_products.length} rewards`}
            </Text>
            <View className="flex-row items-center gap-0.5">
              <Text
                className="font-grotesk-bold text-[11px]"
                style={{ color: COLORS.primary }}
              >
                {campaign.joined ? "View progress" : "View campaign"}
              </Text>
              <ChevronRight size={13} color={COLORS.primary} />
            </View>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}
