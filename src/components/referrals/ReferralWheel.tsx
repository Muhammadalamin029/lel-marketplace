import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, View, Text, useWindowDimensions } from "react-native";
import Svg, { Circle, G, Path, Text as SvgText } from "react-native-svg";
import { Gift } from "lucide-react-native";
import { COLORS } from "@/constants/brand";
import { shadow } from "@/constants/shadows";
import { PrimaryButton } from "@/components/forms";
import type { ReferralRewardProduct } from "@/api";

const PALETTE = [
  "#2563eb",
  "#0ea5e9",
  "#8b5cf6",
  "#ec4899",
  "#f59e0b",
  "#10b981",
  "#ef4444",
  "#14b8a6",
];

function polarPoint(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
}

function truncate(value: string, max = 13) {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

interface ReferralWheelProps {
  wheel: ReferralRewardProduct[];
  spinning: boolean;
  onSpin: () => void;
  /** Winning segment index once the server answers; drives the animation. */
  resultIndex: number | null;
}

export function ReferralWheel({ wheel, spinning, onSpin, resultIndex }: ReferralWheelProps) {
  const { width } = useWindowDimensions();
  const size = Math.min(Math.max(width - 96, 220), 300);
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 10;
  const count = wheel.length;

  const [spinValue] = useState(() => new Animated.Value(0));
  const currentRef = useRef(0);
  const lastResult = useRef<number | null>(null);

  useEffect(() => {
    if (resultIndex === null || count === 0) return;
    if (lastResult.current === resultIndex) return;
    lastResult.current = resultIndex;

    const segAngle = 360 / count;
    const targetCenter = resultIndex * segAngle + segAngle / 2;
    const endWithin = (360 - targetCenter) % 360;
    const base = Math.ceil(currentRef.current / 360) * 360;
    const target = base + 5 * 360 + endWithin;
    currentRef.current = target;

    Animated.timing(spinValue, {
      toValue: target,
      duration: 4200,
      easing: Easing.bezier(0.15, 0.9, 0.25, 1),
      useNativeDriver: true,
    }).start();
  }, [resultIndex, count, spinValue]);

  const rotate = spinValue.interpolate({
    inputRange: [0, 360],
    outputRange: ["0deg", "360deg"],
  });

  const slices = useMemo(() => {
    if (count === 0) return [];
    const segAngle = 360 / count;
    return wheel.map((item, index) => {
      const startAngle = index * segAngle;
      const endAngle = startAngle + segAngle;
      const p1 = polarPoint(cx, cy, radius, startAngle);
      const p2 = polarPoint(cx, cy, radius, endAngle);
      const midAngle = startAngle + segAngle / 2;
      const labelPos = polarPoint(cx, cy, radius * 0.62, midAngle);
      return {
        item,
        p1,
        p2,
        largeArc: segAngle > 180 ? 1 : 0,
        labelPos,
        color: PALETTE[index % PALETTE.length],
      };
    });
  }, [wheel, count, cx, cy, radius]);

  if (count === 0) {
    return (
      <View className="items-center justify-center gap-3 rounded-2xl border border-dashed border-gray-200 py-10">
        <Gift size={32} color="#9ca3af" />
        <Text className="font-manrope text-sm text-gray-400">No reward products are available.</Text>
      </View>
    );
  }

  const locked = spinning || resultIndex !== null;

  return (
    <View className="items-center">
      <View
        style={{ width: size, height: size }}
        className="items-center justify-center"
      >
        <Animated.View
          style={{
            width: size,
            height: size,
            transform: [{ rotate }],
          }}
        >
          <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            {slices.map((slice, index) => (
              <G key={slice.item.product_id ?? String(index)}>
                <Path
                  d={`M ${cx} ${cy} L ${slice.p1.x} ${slice.p1.y} A ${radius} ${radius} 0 ${slice.largeArc} 1 ${slice.p2.x} ${slice.p2.y} Z`}
                  fill={slice.color}
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
                <SvgText
                  x={slice.labelPos.x}
                  y={slice.labelPos.y + 3}
                  fill="#ffffff"
                  fontSize={count > 8 ? 9 : 10}
                  fontWeight="700"
                  textAnchor="middle"
                >
                  {truncate(slice.item.name, count > 8 ? 10 : 13)}
                </SvgText>
              </G>
            ))}
            <Circle cx={cx} cy={cy} r={radius} fill="none" stroke="#ffffff" strokeWidth={2} />
          </Svg>
        </Animated.View>

        {/* Pointer */}
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: -2,
            left: size / 2 - 9,
            width: 0,
            height: 0,
            borderLeftWidth: 9,
            borderRightWidth: 9,
            borderTopWidth: 17,
            borderLeftColor: "transparent",
            borderRightColor: "transparent",
            borderTopColor: COLORS.ink,
          }}
        />

        {/* Hub */}
        <View
          className="items-center justify-center rounded-full bg-white"
          style={[
            {
              position: "absolute",
              left: size / 2 - 27,
              top: size / 2 - 27,
              width: 54,
              height: 54,
              borderWidth: 3,
              borderColor: COLORS.primarySoft,
            },
            shadow.md,
          ]}
        >
          <Gift size={23} color={COLORS.primary} />
        </View>
      </View>

      <View className="w-full mt-6">
        <PrimaryButton
          title={
            resultIndex !== null
              ? "Reward awarded"
              : spinning
                ? "Spinning…"
                : "Spin the wheel"
          }
          onPress={onSpin}
          disabled={locked}
          busy={spinning}
        />
        {resultIndex === null && (
          <Text className="font-manrope text-[11px] text-gray-400 text-center mt-3">
            The winner is chosen securely on our servers.
          </Text>
        )}
      </View>
    </View>
  );
}
