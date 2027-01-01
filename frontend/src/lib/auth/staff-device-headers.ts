
export const STAFF_DEVICE_TOKEN_KEY = "bombay-desk-device-token";

export function getStaffDeviceHeaders(): Record<string, string> {
  if (typeof window === "undefined") {
    return {};
  }

  const deviceToken = window.localStorage.getItem(
    STAFF_DEVICE_TOKEN_KEY,
  );

  if (!deviceToken) {
    return {};
  }

  return {
    "x-bombay-device-token": deviceToken,
  };
}
