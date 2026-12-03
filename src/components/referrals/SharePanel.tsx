import { useState } from "react";
import {
  Platform,
  Share,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Check, Copy, Gift, Share2 } from "lucide-react-native";
import { COLORS } from "@/constants/brand";
import { shadow } from "@/constants/shadows";
import { buildReferralLink } from "@/lib/referralDevice";

function shareMessage(code: string) {
  const link = buildReferralLink(code);
  return {
    title: "Join me on LEL Store",
    message: `Join me on LEL Store and earn rewards. Sign up with my referral link and verify your email: ${link}`,
    url: link,
  };
}

export function SharePanel({
  referralCode,
  compact,
}: {
  referralCode: string;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const link = buildReferralLink(referralCode);

  const copy = async () => {
    try {
      if (Platform.OS === "web") {
        const clipboard = (globalThis as any)?.navigator?.clipboard;
        if (!clipboard?.writeText) return;
        await clipboard.writeText(link);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      } else {
        await Share.share(shareMessage(referralCode));
      }
    } catch {
      // Ignore — the link stays visible and selectable.
    }
  };

  const share = async () => {
    if (Platform.OS === "web") {
      const nav = (globalThis as any)?.navigator;
      try {
        if (nav?.share) {
          await nav.share({
            title: "Join me on LEL Store",
            text: shareMessage(referralCode).message,
            url: link,
          });
          return;
        }
        if (nav?.clipboard?.writeText) {
          await nav.clipboard.writeText(link);
          setCopied(true);
          setTimeout(() => setCopied(false), 2200);
        }
      } catch {
        // User cancelled or the browser blocked sharing.
      }
      return;
    }
    try {
      await Share.share(shareMessage(referralCode));
    } catch {
      // User cancelled or sharing is unavailable.
    }
  };

  return (
    <View
      className={`rounded-2xl bg-white ${compact ? "p-4" : "p-5"}`}
      style={compact ? undefined : shadow.card}
    >
      <View className="flex-row items-center gap-2">
        <View
          className="w-9 h-9 rounded-xl items-center justify-center"
          style={{ backgroundColor: COLORS.primarySoft }}
        >
          <Gift size={16} color={COLORS.primary} />
        </View>
        <View className="flex-1">
          <Text className="text-sm font-grotesk-bold text-gray-900">Invite friends</Text>
          <Text className="font-manrope text-[11px] text-gray-400 mt-0.5">
            Referrals count after your friend verifies their email.
          </Text>
        </View>
      </View>

      <View
        className="mt-4 rounded-xl items-center py-4"
        style={{
          backgroundColor: COLORS.peach,
          borderWidth: 1,
          borderColor: "#ffd9cb",
          borderStyle: "dashed",
        }}
      >
        <Text className="font-manrope text-[10px] tracking-widest text-gray-400 uppercase">
          Your referral code
        </Text>
        <Text
          className="font-grotesk-extrabold text-gray-900 mt-1"
          style={{ fontSize: 24, letterSpacing: 4 }}
        >
          {referralCode}
        </Text>
      </View>

      <View className="mt-3 rounded-lg bg-gray-50 px-3 py-2.5">
        <Text selectable className="font-manrope text-[11px] text-gray-500" numberOfLines={1}>
          {link}
        </Text>
      </View>

      <View className="flex-row gap-2 mt-3">
        <TouchableOpacity
          onPress={share}
          activeOpacity={0.88}
          className="flex-1 rounded-xl py-3.5 flex-row items-center justify-center gap-2"
          style={{ backgroundColor: COLORS.primary }}
        >
          <Share2 size={15} color="#fff" />
          <Text className="text-white text-sm font-grotesk-bold">Share invite link</Text>
        </TouchableOpacity>
        {Platform.OS === "web" && (
          <TouchableOpacity
            onPress={copy}
            activeOpacity={0.85}
            className="w-14 rounded-xl items-center justify-center border border-gray-200"
          >
            {copied ? (
              <Check size={17} color={COLORS.success} />
            ) : (
              <Copy size={17} color="#6b7280" />
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
