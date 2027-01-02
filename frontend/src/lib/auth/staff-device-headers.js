"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.STAFF_DEVICE_TOKEN_KEY = void 0;
exports.getStaffDeviceHeaders = getStaffDeviceHeaders;
exports.STAFF_DEVICE_TOKEN_KEY = "bombay-desk-device-token";
function getStaffDeviceHeaders() {
    if (typeof window === "undefined") {
        return {};
    }
    const deviceToken = window.localStorage.getItem(exports.STAFF_DEVICE_TOKEN_KEY);
    if (!deviceToken) {
        return {};
    }
    return {
        "x-bombay-device-token": deviceToken,
    };
}
//# sourceMappingURL=staff-device-headers.js.map