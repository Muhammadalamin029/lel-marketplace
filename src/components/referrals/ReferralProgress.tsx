import { View, Text } from "react-native";
import { CheckCircle2, Circle, UserCheck } from "lucide-react-native";
import { COLORS } from "@/constants/brand";
import type { ReferralParticipation } from "@/api";

const STATUS_LABEL: Record<string, string> = {
  confirmed: "Verified",
  rejected: "Not counted",
  pending: "Awaiting verification",
  expired: "Expired",
};

const STATUS_COLOR: Record<string, string> = {
  confirmed: "#16a34a",
  rejected: "#ef4444",
  pending: "#d97706",
  expired: "#9ca3af",
};

export function ReferralProgress({
  participation,
}: {
  participation: ReferralParticipation;
}) {
  const confirmed = participation.confirmed_referrals;
  const required = participation.required_referrals;
  const percent =
    required > 0 ? Math.min(100, Math.round((confirmed / required) * 100)) : 100;
  const qualified =
    participation.status === "qualified" || participation.status === "rewarded";

  return (
    <View>
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-sm font-grotesk-bold text-gray-900">
            {confirmed} of {required} verified referral{required === 1 ? "" : "s"}
          </Text>
          <Text className="font-manrope text-xs text-gray-400 mt-0.5">
            {qualified
              ? "You've unlocked your reward."
              : `Refer ${Math.max(0, required - confirmed)} more to unlock your reward.`}
          </Text>
        </View>
        {qualified ? (
          <View className="flex-row items-center gap-1 bg-green-50 px-2.5 py-1 rounded-full">
            <CheckCircle2 size={12} color="#16a34a" />
            <Text className="text-[11px] font-grotesk-bold text-green-700">Qualified</Text>
          </View>
        ) : (
          <View className="flex-row items-center gap-1">
            <Circle size={12} color="#9ca3af" />
            <Text className="text-[11px] font-grotesk-semibold text-gray-400">In progress</Text>
          </View>
        )}
      </View>

      <View className="h-2.5 rounded-full bg-gray-100 overflow-hidden mt-3">
        <View
          className="h-full rounded-full"
          style={{
            width: `${percent}%`,
            backgroundColor: qualified ? COLORS.success : COLORS.primary,
          }}
        />
      </View>
      <Text className="font-manrope text-[10px] text-gray-400 mt-1.5 text-right">
        {percent}% complete
      </Text>

      {participation.referrals.length > 0 && (
        <View className="mt-4 rounded-xl border border-gray-100 bg-gray-50/60 overflow-hidden">
          {participation.referrals.map((entry, index) => (
            <View
              key={entry.id}
              className={`flex-row items-center justify-between px-3 py-2.5 ${
                index === participation.referrals.length - 1 ? "" : "border-b border-gray-100"
              }`}
            >
              <View className="flex-row items-center gap-2 flex-1 min-w-0">
                <UserCheck size={13} color="#9ca3af" />
                <Text className="font-manrope text-xs text-gray-600 flex-1" numberOfLines={1}>
                  {entry.email}
                </Text>
              </View>
              <Text
                className="font-grotesk-semibold text-[11px] ml-2"
                style={{ color: STATUS_COLOR[entry.status] ?? "#9ca3af" }}
              >
                {STATUS_LABEL[entry.status] ?? entry.status}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
