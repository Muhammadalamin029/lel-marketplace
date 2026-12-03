import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import {
  CheckCircle2,
  ChevronRight,
  MapPin,
  Package,
  Plus,
  Truck,
} from "lucide-react-native";
import { COLORS } from "@/constants/brand";
import { shadow } from "@/constants/shadows";
import { fmt } from "@/utils/format";
import { PrimaryButton } from "@/components/forms";
import { addressesApi, getApiError, referralsApi } from "@/api";
import type { Address, ReferralClaim, ReferralOrderSummary } from "@/api";

interface RewardClaimFlowProps {
  claim: ReferralClaim;
}

export function RewardClaimFlow({ claim }: RewardClaimFlowProps) {
  const router = useRouter();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [selectedId, setSelectedId] = useState("");
  const [quote, setQuote] = useState<number | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<ReferralOrderSummary | null>(claim.order);

  const effectiveAddressId = useMemo(() => {
    if (selectedId && addresses.some((a) => a.id === selectedId)) return selectedId;
    const preferred = addresses.find((a) => a.is_default) ?? addresses[0];
    return preferred?.id ?? "";
  }, [selectedId, addresses]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoadingAddresses(true);
      addressesApi
        .list()
        .then((list) => {
          if (active) setAddresses(list);
        })
        .catch(() => {
          if (active) setAddresses([]);
        })
        .finally(() => {
          if (active) setLoadingAddresses(false);
        });
      return () => {
        active = false;
      };
    }, []),
  );

  useEffect(() => {
    if (!claim.customer_pays_delivery || !effectiveAddressId) {
      setQuote(0);
      return;
    }
    let active = true;
    setQuoting(true);
    referralsApi
      .deliveryQuote(claim.id, effectiveAddressId)
      .then((result) => {
        if (active) setQuote(result.delivery_fee ?? 0);
      })
      .catch(() => {
        if (active) setQuote(null);
      })
      .finally(() => {
        if (active) setQuoting(false);
      });
    return () => {
      active = false;
    };
  }, [claim.id, claim.customer_pays_delivery, effectiveAddressId]);

  const placeOrder = async () => {
    if (!effectiveAddressId) {
      setError("Add a delivery address before claiming your reward.");
      return;
    }
    setPlacing(true);
    setError(null);
    try {
      const result = await referralsApi.createRewardOrder(claim.id, effectiveAddressId);
      setOrder(result.order ?? result.claim?.order ?? null);
    } catch (e) {
      setError(getApiError(e));
    } finally {
      setPlacing(false);
    }
  };

  if (order) {
    return (
      <View className="gap-4">
        <View className="flex-row items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4">
          <CheckCircle2 size={22} color="#16a34a" style={{ marginTop: 1 }} />
          <View className="flex-1">
            <Text className="font-grotesk-bold text-sm text-green-800">Reward order placed</Text>
            <Text className="font-manrope text-xs text-green-700 mt-1">
              Your reward is on its way through our fulfilment queue.
            </Text>
          </View>
        </View>

        <View className="rounded-2xl bg-white p-5" style={shadow.card}>
          <View className="flex-row items-center justify-between py-1.5">
            <Text className="font-manrope text-xs text-gray-400">Order</Text>
            <Text className="font-grotesk-semibold text-xs text-gray-900">
              #{order.id.slice(0, 8).toUpperCase()}
            </Text>
          </View>
          <View className="flex-row items-center justify-between py-1.5">
            <Text className="font-manrope text-xs text-gray-400">Status</Text>
            <View className="bg-gray-100 rounded-full px-2.5 py-1">
              <Text className="font-grotesk-semibold text-[11px] text-gray-700 capitalize">
                {order.status.replace(/_/g, " ")}
              </Text>
            </View>
          </View>
          <View className="flex-row items-center justify-between py-1.5">
            <Text className="font-manrope text-xs text-gray-400">Delivery fee</Text>
            <Text className="font-grotesk-bold text-xs text-gray-900">
              {order.delivery_fee > 0 ? fmt(order.delivery_fee) : "Free"}
            </Text>
          </View>

          {order.delivery_fee > 0 && (
            <View className="flex-row items-start gap-2 rounded-xl bg-amber-50 p-3 mt-3">
              <Truck size={14} color="#b45309" style={{ marginTop: 1 }} />
              <Text className="font-manrope text-[11px] text-amber-700 flex-1">
                A delivery fee of {fmt(order.delivery_fee)} is due. Pay it from the
                order page to release fulfilment.
              </Text>
            </View>
          )}

          <TouchableOpacity
            onPress={() => router.push(`/order-details?id=${order.id}` as any)}
            activeOpacity={0.85}
            className="mt-4 rounded-xl border border-gray-200 py-3.5 flex-row items-center justify-center gap-2"
          >
            <Package size={15} color="#111827" />
            <Text className="text-sm font-grotesk-bold text-gray-900">View order</Text>
            <ChevronRight size={14} color="#9ca3af" />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View className="gap-4">
      <View className="rounded-2xl bg-white p-5" style={shadow.card}>
        <Text className="text-sm font-grotesk-bold text-gray-900">Delivery address</Text>
        <Text className="font-manrope text-[11px] text-gray-400 mt-0.5">
          Your reward is delivered — there is no pickup option.
        </Text>

        {loadingAddresses ? (
          <View className="flex-row items-center gap-2 py-6">
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text className="font-manrope text-xs text-gray-400">Loading addresses…</Text>
          </View>
        ) : addresses.length === 0 ? (
          <TouchableOpacity
            onPress={() => router.push("/addresses" as any)}
            activeOpacity={0.85}
            className="mt-4 rounded-xl border border-dashed border-gray-200 items-center py-6"
          >
            <MapPin size={24} color="#9ca3af" />
            <Text className="font-manrope text-xs text-gray-500 mt-2 text-center px-6">
              You have no saved addresses.
            </Text>
            <View className="flex-row items-center gap-1 mt-2">
              <Plus size={13} color={COLORS.primary} />
              <Text className="text-xs font-grotesk-bold" style={{ color: COLORS.primary }}>
                Add an address
              </Text>
            </View>
          </TouchableOpacity>
        ) : (
          <View className="gap-2 mt-4">
            {addresses.map((address) => {
              const active = address.id === effectiveAddressId;
              return (
                <TouchableOpacity
                  key={address.id}
                  onPress={() => setSelectedId(address.id)}
                  activeOpacity={0.85}
                  className="flex-row items-start gap-3 rounded-xl border p-3"
                  style={{
                    borderColor: active ? COLORS.primary : "#e5e7eb",
                    backgroundColor: active ? COLORS.primarySoft : "#fff",
                  }}
                >
                  <View
                    className="w-5 h-5 rounded-full border items-center justify-center mt-0.5"
                    style={{ borderColor: active ? COLORS.primary : "#d1d5db" }}
                  >
                    {active && (
                      <View
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: COLORS.primary }}
                      />
                    )}
                  </View>
                  <View className="flex-1 min-w-0">
                    <Text className="text-xs font-grotesk-bold text-gray-900">
                      {address.title}
                    </Text>
                    <Text className="font-manrope text-[11px] text-gray-500 mt-0.5">
                      {address.street_address}, {address.city}, {address.state_province}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              onPress={() => router.push("/addresses" as any)}
              activeOpacity={0.8}
              className="flex-row items-center justify-center gap-1.5 py-2"
            >
              <Plus size={13} color={COLORS.primary} />
              <Text className="text-xs font-grotesk-bold" style={{ color: COLORS.primary }}>
                Manage addresses
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View className="rounded-2xl bg-white p-5" style={shadow.card}>
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Truck size={15} color="#6b7280" />
            <Text className="font-manrope text-xs text-gray-500">Delivery fee</Text>
          </View>
          {!claim.customer_pays_delivery ? (
            <Text className="font-grotesk-bold text-sm text-green-600">Free</Text>
          ) : quoting ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <Text className="font-grotesk-bold text-sm text-gray-900">
              {quote === null ? "—" : fmt(quote)}
            </Text>
          )}
        </View>

        {!claim.customer_pays_delivery && (
          <View className="flex-row items-center gap-2 mt-3">
            <CheckCircle2 size={13} color="#16a34a" />
            <Text className="font-manrope text-[11px] text-green-700">
              Free delivery is included with your reward.
            </Text>
          </View>
        )}

        {!!error && (
          <Text className="font-manrope text-xs text-red-600 mt-3">{error}</Text>
        )}

        <View className="mt-4">
          <PrimaryButton
            title="Place my free reward order"
            onPress={placeOrder}
            disabled={!effectiveAddressId || quoting}
            busy={placing}
          />
        </View>
        <Text className="font-manrope text-[10px] text-gray-400 text-center mt-3">
          Your reward order enters the normal fulfilment queue and can be tracked
          from your orders page.
        </Text>
      </View>
    </View>
  );
}
