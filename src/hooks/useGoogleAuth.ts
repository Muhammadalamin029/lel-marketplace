import { useCallback, useState } from "react";
import { Platform } from "react-native";
import {
  GoogleSignin,
  isErrorWithCode,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import { useAuthStore } from "@/store/authStore";

const CANCELLED_MESSAGE = "Google sign-in was cancelled.";

function webClientId(): string {
  return (
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ??
    process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ??
    ""
  );
}

function iosClientId(): string {
  return process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? "";
}

export function isGoogleAuthConfigured(): boolean {
  return webClientId().length > 0;
}

/**
 * Normalised result handed to handleGoogleResponse(). Mirrors the shape the
 * screens already consume from the previous expo-auth-session flow so they
 * need no changes.
 */
export type GoogleAuthResponse =
  | { type: "success"; params: { id_token: string } }
  | { type: "error"; error: { message: string } };

// GoogleSignin.configure() is global native state; only reconfigure when the
// web client ID actually changes (env swap, dev reload).
let configuredForClientId: string | null = null;

function ensureConfigured(): void {
  const web = webClientId();
  if (configuredForClientId === web) return;
  const ios = iosClientId();
  GoogleSignin.configure({
    webClientId: web,
    // On iOS the server client (webClientId) determines the ID token audience;
    // iosClientId only identifies the app to Google.
    ...(ios ? { iosClientId: ios } : {}),
    scopes: ["openid", "profile", "email"],
    offlineAccess: false,
  });
  configuredForClientId = web;
}

function messageForError(error: unknown): string {
  if (isErrorWithCode(error)) {
    switch (error.code) {
      case statusCodes.SIGN_IN_CANCELLED:
        return CANCELLED_MESSAGE;
      case statusCodes.IN_PROGRESS:
        return "Google sign-in is already in progress.";
      case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
        return "Google Play Services is unavailable or out of date on this device.";
      default:
        break;
    }
  }
  return error instanceof Error
    ? error.message
    : "Google sign-in failed. Please try again.";
}

/**
 * Google Sign-In via the native SDK. Returns an ID token whose audience is the
 * web client, which the backend already verifies (POST /auth/google).
 */
export function useGoogleIdTokenRequest() {
  const configured = isGoogleAuthConfigured();
  const [response, setResponse] = useState<GoogleAuthResponse | null>(null);

  const promptAsync = useCallback(async () => {
    if (!configured) return;
    try {
      ensureConfigured();
      if (Platform.OS === "android") {
        await GoogleSignin.hasPlayServices({
          showPlayServicesUpdateDialog: true,
        });
      }
      const result = await GoogleSignin.signIn();
      if (result.type !== "success") {
        setResponse({ type: "error", error: { message: CANCELLED_MESSAGE } });
        return;
      }
      const idToken = result.data.idToken;
      if (!idToken) {
        setResponse({
          type: "error",
          error: {
            message: "Google did not return an ID token. Please try again.",
          },
        });
        return;
      }
      setResponse({ type: "success", params: { id_token: idToken } });
    } catch (error) {
      setResponse({ type: "error", error: { message: messageForError(error) } });
    }
  }, [configured]);

  return {
    // Screens only use this for a truthiness check on the button's disabled state.
    request: configured ? ({} as const) : null,
    response,
    promptAsync,
    redirectUri: "",
    configured,
  };
}

export async function handleGoogleResponse(
  response: GoogleAuthResponse | null,
  redirect?: string | string[],
): Promise<{ redirectTarget: string }> {
  if (!response || response.type !== "success") {
    const message =
      response?.type === "error" ? response.error.message : CANCELLED_MESSAGE;
    throw new Error(message);
  }
  const idToken = response.params.id_token;
  if (!idToken) {
    throw new Error("Google did not return an ID token. Please try again.");
  }
  await useAuthStore.getState().loginWithGoogle(idToken);
  const { user } = useAuthStore.getState();
  if (!user?.email_verified) {
    return {
      redirectTarget: `/(auth)/verify-email?email=${encodeURIComponent(user?.email ?? "")}`,
    };
  }
  const target =
    typeof redirect === "string" && redirect.length > 0 ? redirect : "/(tabs)";
  return { redirectTarget: target };
}
