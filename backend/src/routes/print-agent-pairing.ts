import type { FastifyInstance, FastifyRequest } from "fastify";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
    createHash,
    randomBytes,
    randomInt,
    timingSafeEqual,
} from "node:crypto";

import { env } from "../config/env.js";

/* ============================================================================
 * TYPES
 * ========================================================================== */

interface PairingCodeBody {
    branchId?: string;
}

interface PairAgentBody {
    pairingCode?: string;
    deviceId?: string;
    agentName?: string;
    platform?: string;
}

interface AuthenticatedUser {
    id: string;
    email?: string | null;
}

/* ============================================================================
 * SUPABASE
 * ========================================================================== */

function getSupabase(): SupabaseClient {
    return createClient(
        env.supabaseUrl,
        env.supabaseServiceRoleKey,
        {
            auth: {
                autoRefreshToken: false,
                persistSession: false,
            },
        },
    );
}

/* ============================================================================
 * AUTH
 * ========================================================================== */

async function getAuthenticatedUser(
    request: FastifyRequest,
): Promise<AuthenticatedUser> {
    const authorization = request.headers.authorization;

    if (!authorization) {
        throw new Error("Authorization token required");
    }

    const [scheme, token] =
        authorization.trim().split(/\s+/);

    if (
        scheme?.toLowerCase() !== "bearer" ||
        !token
    ) {
        throw new Error(
            "Invalid authorization header",
        );
    }

    const supabase = getSupabase();

    const {
        data: { user },
        error,
    } = await supabase.auth.getUser(token);

    if (error || !user) {
        throw new Error(
            error?.message ??
            "Invalid or expired session",
        );
    }

    return {
        id: user.id,
        email: user.email,
    };
}

/* ============================================================================
 * RESTAURANT
 * ========================================================================== */

async function getUserRestaurant(
    userId: string,
) {
    const supabase = getSupabase();

    const { data: membership, error: membershipError } =
        await supabase
            .from("restaurant_members")
            .select("restaurant_id, role")
            .eq("user_id", userId)
            .maybeSingle();

    if (membershipError) {
        throw new Error(
            membershipError.message,
        );
    }

    if (!membership?.restaurant_id) {
        throw new Error(
            "Restaurant membership not found.",
        );
    }

    const { data: restaurant, error } =
        await supabase
            .from("restaurants")
            .select("id, name")
            .eq(
                "id",
                membership.restaurant_id,
            )
            .maybeSingle();

    if (error) {
        throw new Error(error.message);
    }

    if (!restaurant) {
        throw new Error(
            "Restaurant not found.",
        );
    }

    return {
        restaurant,
        role: membership.role,
    };
}

/* ============================================================================
 * HELPERS
 * ========================================================================== */

function normalize(value: unknown) {
    return String(value ?? "")
        .normalize("NFKC")
        .trim();
}

function normalizeCode(value: unknown) {
    return normalize(value)
        .replace(/\s+/g, "");
}

function hash(value: string) {
    return createHash("sha256")
        .update(value)
        .digest("hex");
}

function generatePairingCode() {
    return randomInt(
        0,
        1_000_000,
    )
        .toString()
        .padStart(6, "0");
}

function generateCredential() {
    return randomBytes(32)
        .toString("base64url");
}

function safeEqual(
    a: string,
    b: string,
) {
    const aBuffer =
        Buffer.from(a, "utf8");

    const bBuffer =
        Buffer.from(b, "utf8");

    if (
        aBuffer.length !==
        bBuffer.length
    ) {
        return false;
    }

    return timingSafeEqual(
        aBuffer,
        bBuffer,
    );
}

function getApiBaseUrl(
    request: FastifyRequest,
) {
    if (env.printAgentApiUrl) {
        return env.printAgentApiUrl.replace(
            /\/+$/,
            "",
        );
    }

    const forwardedProto =
        request.headers["x-forwarded-proto"];

    const protocol =
        typeof forwardedProto === "string"
            ? forwardedProto.split(",")[0]
            : "http";

    const host =
        request.headers.host ??
        `localhost:${env.port}`;

    return `${protocol}://${host}`;
}

function getWebSocketUrl(
    request: FastifyRequest,
) {
    const apiBaseUrl =
        getApiBaseUrl(request);

    return apiBaseUrl
        .replace(/^https:\/\//i, "wss://")
        .replace(/^http:\/\//i, "ws://")
        .concat("/ws/print-agent");
}

/* ============================================================================
 * ROUTES
 * ========================================================================== */

export async function printAgentPairingRoutes(
    app: FastifyInstance,
) {
    /* ==========================================================================
     * GENERATE PAIRING CODE
     *
     * Requires:
     * Authorization: Bearer <SUPABASE_ACCESS_TOKEN>
     * ======================================================================== */

    app.post(
        "/print-agent/pairing-code",
        async (request, reply) => {
            try {
                const body =
                    (request.body as PairingCodeBody) ??
                    {};

                const branchId =
                    normalize(body.branchId);

                if (!branchId) {
                    return reply.code(400).send({
                        success: false,
                        message:
                            "branchId is required.",
                    });
                }

                const user =
                    await getAuthenticatedUser(
                        request,
                    );

                const {
                    restaurant,
                } =
                    await getUserRestaurant(
                        user.id,
                    );

                const supabase =
                    getSupabase();

                /* ---------------------------------------------------------------
                 * Validate branch belongs to user's restaurant
                 * ------------------------------------------------------------- */

                const {
                    data: branch,
                    error: branchError,
                } = await supabase
                    .from("branches")
                    .select(
                        "id, restaurant_id, name, code, is_active",
                    )
                    .eq("id", branchId)
                    .eq(
                        "restaurant_id",
                        restaurant.id,
                    )
                    .maybeSingle();

                if (branchError) {
                    throw new Error(
                        branchError.message,
                    );
                }

                if (!branch) {
                    return reply.code(404).send({
                        success: false,
                        message:
                            "Branch not found or does not belong to your restaurant.",
                    });
                }

                if (!branch.is_active) {
                    return reply.code(400).send({
                        success: false,
                        message:
                            "This branch is inactive.",
                    });
                }

                /* ---------------------------------------------------------------
                 * Generate one-time pairing code
                 * ------------------------------------------------------------- */

                const pairingCode =
                    generatePairingCode();

                const codeHash =
                    hash(pairingCode);

                const expiresAt =
                    new Date(
                        Date.now() +
                        5 * 60 * 1000,
                    ).toISOString();

                /*
                 * Invalidate older unused codes
                 * for this branch.
                 */

                await supabase
                    .from(
                        "print_agent_pairing_codes",
                    )
                    .update({
                        used_at:
                            new Date().toISOString(),
                    })
                    .eq(
                        "restaurant_id",
                        restaurant.id,
                    )
                    .eq(
                        "branch_id",
                        branch.id,
                    )
                    .is("used_at", null);

                const {
                    error: insertError,
                } = await supabase
                    .from(
                        "print_agent_pairing_codes",
                    )
                    .insert({
                        restaurant_id:
                            restaurant.id,

                        branch_id:
                            branch.id,

                        code_hash:
                            codeHash,

                        expires_at:
                            expiresAt,

                        created_by:
                            user.id,
                    });

                if (insertError) {
                    throw new Error(
                        insertError.message,
                    );
                }

                const apiBaseUrl =
                    getApiBaseUrl(request);

                const websocketUrl =
                    getWebSocketUrl(request);

                return reply.send({
                    success: true,

                    pairingCode,

                    expiresAt,

                    expiresIn: 300,

                    branch: {
                        id: branch.id,
                        name: branch.name,
                        code: branch.code,
                    },

                    restaurant: {
                        id: restaurant.id,
                        name: restaurant.name,
                    },

                    qr: {
                        type: "bdpa_pair",
                        code: pairingCode,
                        apiUrl: `${apiBaseUrl}/api/v1`,
                        websocketUrl,
                    },
                });
            } catch (error) {
                request.log.error(
                    error,
                    "Print Agent pairing code generation failed.",
                );

                return reply.code(500).send({
                    success: false,
                    message:
                        "Failed to generate Print Agent pairing code.",
                    error:
                        String(error),
                });
            }
        },
    );

    /* ==========================================================================
     * PAIR PRINT AGENT
     *
     * IMPORTANT:
     * This endpoint does NOT require a Supabase access token.
     *
     * ======================================================================== */

    app.post(
        "/print-agent/pair",
        async (request, reply) => {
            try {
                const body =
                    (request.body as PairAgentBody) ??
                    {};

                const pairingCode =
                    normalizeCode(
                        body.pairingCode,
                    );

                const deviceId =
                    normalize(body.deviceId);

                const agentName =
                    normalize(
                        body.agentName,
                    ) ||
                    "Bombay Desk Print Agent";

                const platform =
                    normalize(
                        body.platform,
                    ) || "unknown";

                /* ---------------------------------------------------------------
                 * Validate request
                 * ------------------------------------------------------------- */

                if (!/^\d{6}$/.test(pairingCode)) {
                    return reply.code(400).send({
                        success: false,
                        message:
                            "A valid 6-digit pairing code is required.",
                    });
                }

                if (!deviceId) {
                    return reply.code(400).send({
                        success: false,
                        message:
                            "deviceId is required.",
                    });
                }

                if (deviceId.length > 255) {
                    return reply.code(400).send({
                        success: false,
                        message:
                            "deviceId is too long.",
                    });
                }

                if (agentName.length > 120) {
                    return reply.code(400).send({
                        success: false,
                        message:
                            "agentName is too long.",
                    });
                }

                if (platform.length > 50) {
                    return reply.code(400).send({
                        success: false,
                        message:
                            "platform is too long.",
                    });
                }

                const supabase =
                    getSupabase();

                const codeHash =
                    hash(pairingCode);

                /* ---------------------------------------------------------------
                 * Find active pairing code
                 * ------------------------------------------------------------- */

                const {
                    data: pairing,
                    error: pairingError,
                } = await supabase
                    .from(
                        "print_agent_pairing_codes",
                    )
                    .select(
                        `
              id,
              restaurant_id,
              branch_id,
              code_hash,
              expires_at,
              used_at
            `,
                    )
                    .eq(
                        "code_hash",
                        codeHash,
                    )
                    .is(
                        "used_at",
                        null,
                    )
                    .maybeSingle();

                if (pairingError) {
                    throw new Error(
                        pairingError.message,
                    );
                }

                if (!pairing) {
                    return reply.code(400).send({
                        success: false,
                        message:
                            "Invalid or already used pairing code.",
                    });
                }

                /* ---------------------------------------------------------------
                 * Expiration check
                 * ------------------------------------------------------------- */

                const expiresAt =
                    new Date(
                        pairing.expires_at,
                    );

                if (
                    Number.isNaN(
                        expiresAt.getTime(),
                    ) ||
                    expiresAt.getTime() <=
                    Date.now()
                ) {
                    return reply.code(400).send({
                        success: false,
                        message:
                            "Pairing code has expired. Generate a new code.",
                    });
                }

                /* ---------------------------------------------------------------
                 * Extra hash comparison
                 * ------------------------------------------------------------- */

                if (
                    !safeEqual(
                        pairing.code_hash,
                        codeHash,
                    )
                ) {
                    return reply.code(400).send({
                        success: false,
                        message:
                            "Invalid pairing code.",
                    });
                }

                /* ---------------------------------------------------------------
                 * Validate branch still exists
                 * ------------------------------------------------------------- */

                const {
                    data: branch,
                    error: branchError,
                } = await supabase
                    .from("branches")
                    .select(
                        "id, restaurant_id, name, code, is_active",
                    )
                    .eq(
                        "id",
                        pairing.branch_id,
                    )
                    .eq(
                        "restaurant_id",
                        pairing.restaurant_id,
                    )
                    .maybeSingle();

                if (branchError) {
                    throw new Error(
                        branchError.message,
                    );
                }

                if (!branch) {
                    return reply.code(404).send({
                        success: false,
                        message:
                            "Branch associated with this pairing code no longer exists.",
                    });
                }

                /* ---------------------------------------------------------------
        * Load restaurant information
        * ------------------------------------------------------------- */

                const {
                    data: restaurant,
                    error: restaurantError,
                } = await supabase
                    .from("restaurants")
                    .select("id, name")
                    .eq("id", pairing.restaurant_id)
                    .maybeSingle();

                if (restaurantError) {
                    throw new Error(
                        restaurantError.message,
                    );
                }

                if (!restaurant) {
                    return reply.code(404).send({
                        success: false,
                        message:
                            "Restaurant associated with this pairing code no longer exists.",
                    });
                }

                /* ---------------------------------------------------------------
                 * Generate permanent device credential
                 * ------------------------------------------------------------- */

                const credential =
                    generateCredential();

                const credentialHash =
                    hash(credential);

                /* ---------------------------------------------------------------
                 * Re-pair existing device
                 *
                 * A device can be moved/re-paired to a new branch.
                 * The old credential becomes invalid.
                 * ------------------------------------------------------------- */

                const {
                    data: existingAgent,
                    error: existingError,
                } = await supabase
                    .from("print_agents")
                    .select(
                        "id",
                    )
                    .eq(
                        "device_id",
                        deviceId,
                    )
                    .maybeSingle();

                if (existingError) {
                    throw new Error(
                        existingError.message,
                    );
                }

                let agent;

                if (existingAgent) {
                    const {
                        data: updatedAgent,
                        error: updateError,
                    } = await supabase
                        .from("print_agents")
                        .update({
                            restaurant_id:
                                pairing.restaurant_id,

                            branch_id:
                                pairing.branch_id,

                            name:
                                agentName,

                            platform:
                                platform,

                            credential_hash:
                                credentialHash,

                            is_active:
                                true,

                            last_seen_at:
                                new Date().toISOString(),

                            updated_at:
                                new Date().toISOString(),
                        })
                        .eq(
                            "id",
                            existingAgent.id,
                        )
                        .select(
                            `
                id,
                restaurant_id,
                branch_id,
                device_id,
                name,
                platform,
                is_active
              `,
                        )
                        .single();

                    if (updateError) {
                        throw new Error(
                            updateError.message,
                        );
                    }

                    agent = updatedAgent;
                } else {
                    const {
                        data: createdAgent,
                        error: createError,
                    } = await supabase
                        .from("print_agents")
                        .insert({
                            restaurant_id:
                                pairing.restaurant_id,

                            branch_id:
                                pairing.branch_id,

                            device_id:
                                deviceId,

                            name:
                                agentName,

                            platform:
                                platform,

                            credential_hash:
                                credentialHash,

                            is_active:
                                true,

                            last_seen_at:
                                new Date().toISOString(),
                        })
                        .select(
                            `
                id,
                restaurant_id,
                branch_id,
                device_id,
                name,
                platform,
                is_active
              `,
                        )
                        .single();

                    if (createError) {
                        throw new Error(
                            createError.message,
                        );
                    }

                    agent = createdAgent;
                }

                /* ---------------------------------------------------------------
                 * Mark pairing code as consumed
                 * ------------------------------------------------------------- */

                const {
                    error: consumeError,
                } = await supabase
                    .from(
                        "print_agent_pairing_codes",
                    )
                    .update({
                        used_at:
                            new Date().toISOString(),
                    })
                    .eq(
                        "id",
                        pairing.id,
                    )
                    .is(
                        "used_at",
                        null,
                    );

                if (consumeError) {
                    throw new Error(
                        consumeError.message,
                    );
                }

                /* ---------------------------------------------------------------
                 * Return credential ONCE
                 * ------------------------------------------------------------- */

                const apiBaseUrl =
                    getApiBaseUrl(request);

                const websocketUrl =
                    getWebSocketUrl(request);

                request.log.info(
                    {
                        agentId: agent.id,
                        deviceId: agent.device_id,
                        restaurantId:
                            agent.restaurant_id,
                        branchId:
                            agent.branch_id,
                        platform:
                            agent.platform,
                    },
                    "Print Agent paired successfully.",
                );

                return reply.send({
                    success: true,

                    agent: {
                        agentId: agent.id,
                        deviceId: agent.device_id,
                        restaurantId: agent.restaurant_id,
                        branchId: agent.branch_id,
                        name: agent.name,
                        platform: agent.platform,
                    },

                    restaurant: {
                        id: restaurant.id,
                        name: restaurant.name,
                    },

                    branch: {
                        id: branch.id,
                        name: branch.name,
                        code: branch.code,
                    },

                    credential,

                    api: {
                        baseUrl: apiBaseUrl,
                        websocketUrl,
                    },

                    message:
                        "Print Agent paired successfully. Store the credential securely.",
                });
            } catch (error) {
                request.log.error(
                    error,
                    "Print Agent pairing failed.",
                );

                return reply.code(500).send({
                    success: false,
                    message:
                        "Failed to pair Print Agent.",
                    error:
                        String(error),
                });
            }
        },
    );
}