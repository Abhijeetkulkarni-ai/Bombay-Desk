import type { FastifyInstance, FastifyRequest } from "fastify";

import { createClient } from "@supabase/supabase-js";

import { env } from "../config/env.js";

/* -------------------------------------------------------------------------- */
/* Supabase                                                                    */
/* -------------------------------------------------------------------------- */

const supabase = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

/* -------------------------------------------------------------------------- */
/* Types                                                                       */
/* -------------------------------------------------------------------------- */

type TableStatus =
  | "available"
  | "occupied"
  | "reserved"
  | "cleaning"
  | "out_of_service";

type TableShape = "square" | "rectangle" | "round";

type TableLayoutFields = {
  section?: string | null;
  shape?: TableShape | null;
  position_x?: number | null;
  position_y?: number | null;
  width?: number | null;
  height?: number | null;
};

type CreateTableBody = {
  branch_id?: string;
  table_number?: string;
  capacity?: number;
  status?: TableStatus;
} & TableLayoutFields;

type UpdateTableBody = {
  table_number?: string;
  capacity?: number;
  status?: TableStatus;
} & TableLayoutFields;

type SeatGuestsBody = {
  guests?: number;
};

type QueryString = {
  branch_id?: string;
};

type Params = {
  id: string;
};

type FloorObjectBody = {
  object_type?: FloorObjectType;
  label?: string | null;
  section?: string | null;
  position_x?: number | null;
  position_y?: number | null;
  width?: number | null;
  height?: number | null;
  rotation?: number | null;
  z_index?: number | null;
  properties?: Record<string, unknown> | null;
};
/* -------------------------------------------------------------------------- */
/* Constants                                                                   */
/* -------------------------------------------------------------------------- */

const TABLE_SELECT = `
  id,
  branch_id,
  table_number,
  capacity,
  status,
  section,
  shape,
  position_x,
  position_y,
  width,
  height,
  created_at,
  updated_at
`;

const VALID_STATUSES: TableStatus[] = [
  "available",
  "occupied",
  "reserved",
  "cleaning",
  "out_of_service",
];

const VALID_SHAPES: TableShape[] = ["square", "rectangle", "round"];

/*
 * These are the active order statuses in your database.
 *
 * order_status enum:
 * pending
 * confirmed
 * preparing
 * ready
 * served
 * completed
 * cancelled
 */
const ACTIVE_ORDER_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "served",
] as const;

type FloorObjectType =
  | "wall"
  | "partition"
  | "door"
  | "window"
  | "chair"
  | "booth"
  | "sofa"
  | "counter"
  | "bar"
  | "plant"
  | "entrance"
  | "emergency_exit"
  | "decor"
  | "column"
  | "service_station"
  | "kitchen"
  | "restroom"
  | "divider";

const FLOOR_OBJECT_TYPES: FloorObjectType[] = [
  "wall",
  "partition",
  "door",
  "window",
  "chair",
  "booth",
  "sofa",
  "counter",
  "bar",
  "plant",
  "entrance",
  "emergency_exit",
  "decor",
  "column",
  "service_station",
  "kitchen",
  "restroom",
  "divider",
];

type FloorObjectParams = {
  id: string;
};

const FLOOR_OBJECT_SELECT = `
  id,
  branch_id,
  object_type,
  label,
  section,
  position_x,
  position_y,
  width,
  height,
  rotation,
  z_index,
  properties,
  created_at,
  updated_at
`;
/* -------------------------------------------------------------------------- */
/* Layout validation                                                           */
/* -------------------------------------------------------------------------- */

type LayoutValidationResult = {
  valid: boolean;
  message?: string;
};

function validateLayout(layout: TableLayoutFields): LayoutValidationResult {
  if (layout.section !== undefined && layout.section !== null) {
    if (
      typeof layout.section !== "string" ||
      layout.section.trim().length === 0 ||
      layout.section.trim().length > 80
    ) {
      return {
        valid: false,
        message: "section must contain between 1 and 80 characters",
      };
    }
  }

  if (
    layout.shape !== undefined &&
    layout.shape !== null &&
    !VALID_SHAPES.includes(layout.shape)
  ) {
    return {
      valid: false,
      message: "shape must be square, rectangle, or round",
    };
  }

  const numericFields = [
    "position_x",
    "position_y",
    "width",
    "height",
  ] as const;

  for (const field of numericFields) {
    const value = layout[field];

    if (value === undefined || value === null) {
      continue;
    }

    if (typeof value !== "number" || !Number.isFinite(value)) {
      return {
        valid: false,
        message: `${field} must be a valid number`,
      };
    }

    if (field === "position_x" || field === "position_y") {
      if (value < 0 || value > 100) {
        return {
          valid: false,
          message: `${field} must be between 0 and 100`,
        };
      }
    }

    if (field === "width" || field === "height") {
      if (value <= 0 || value > 100) {
        return {
          valid: false,
          message: `${field} must be greater than 0 and at most 100`,
        };
      }
    }
  }

  const x = layout.position_x;
  const y = layout.position_y;
  const width = layout.width;
  const height = layout.height;

  if (
    x !== undefined &&
    x !== null &&
    width !== undefined &&
    width !== null &&
    x + width > 100
  ) {
    return {
      valid: false,
      message: "Table width exceeds the floor boundary",
    };
  }

  if (
    y !== undefined &&
    y !== null &&
    height !== undefined &&
    height !== null &&
    y + height > 100
  ) {
    return {
      valid: false,
      message: "Table height exceeds the floor boundary",
    };
  }

  return {
    valid: true,
  };
}

function validateFloorObject(body: FloorObjectBody): string | null {
  if (
    body.object_type !== undefined &&
    !FLOOR_OBJECT_TYPES.includes(body.object_type)
  ) {
    return "Invalid floor object type";
  }

  if (
    body.label !== undefined &&
    body.label !== null &&
    (typeof body.label !== "string" || body.label.trim().length > 100)
  ) {
    return "label must be 100 characters or fewer";
  }

  if (
    body.section !== undefined &&
    body.section !== null &&
    (typeof body.section !== "string" ||
      body.section.trim().length === 0 ||
      body.section.trim().length > 80)
  ) {
    return "section must contain between 1 and 80 characters";
  }

  const numericFields = [
    "position_x",
    "position_y",
    "width",
    "height",
    "rotation",
    "z_index",
  ] as const;

  for (const field of numericFields) {
    const value = body[field];

    if (value === undefined || value === null) {
      continue;
    }

    if (typeof value !== "number" || !Number.isFinite(value)) {
      return `${field} must be a valid number`;
    }
  }

  if (
    body.position_x !== undefined &&
    body.position_x !== null &&
    (body.position_x < 0 || body.position_x > 100)
  ) {
    return "position_x must be between 0 and 100";
  }

  if (
    body.position_y !== undefined &&
    body.position_y !== null &&
    (body.position_y < 0 || body.position_y > 100)
  ) {
    return "position_y must be between 0 and 100";
  }

  if (
    body.width !== undefined &&
    body.width !== null &&
    (body.width <= 0 || body.width > 100)
  ) {
    return "width must be greater than 0 and at most 100";
  }

  if (
    body.height !== undefined &&
    body.height !== null &&
    (body.height <= 0 || body.height > 100)
  ) {
    return "height must be greater than 0 and at most 100";
  }

  if (
    body.rotation !== undefined &&
    body.rotation !== null &&
    (body.rotation < -360 || body.rotation > 360)
  ) {
    return "rotation must be between -360 and 360";
  }

  if (
    body.z_index !== undefined &&
    body.z_index !== null &&
    !Number.isInteger(body.z_index)
  ) {
    return "z_index must be an integer";
  }

  if (
    body.properties !== undefined &&
    body.properties !== null &&
    (typeof body.properties !== "object" || Array.isArray(body.properties))
  ) {
    return "properties must be an object";
  }

  const x = body.position_x ?? 0;
  const y = body.position_y ?? 0;
  const width = body.width ?? 8;
  const height = body.height ?? 8;

  if (x + width > 100 || y + height > 100) {
    return "Floor object exceeds the floor boundary";
  }

  return null;
}

/* -------------------------------------------------------------------------- */
/* Authentication                                                              */
/* -------------------------------------------------------------------------- */

function getBearerToken(request: FastifyRequest): string | null {
  const authorization = request.headers.authorization;

  if (!authorization) {
    return null;
  }

  const match = authorization.match(/^Bearer\s+(.+)$/i);

  return match?.[1] ?? null;
}

async function authenticate(request: FastifyRequest) {
  const token = getBearerToken(request);

  if (!token) {
    return {
      user: null,
      error: "Authorization token required",
    };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) {
    return {
      user: null,
      error: "Invalid or expired session",
    };
  }

  return {
    user,
    error: null,
  };
}

/* -------------------------------------------------------------------------- */
/* Branch authorization                                                        */
/* -------------------------------------------------------------------------- */

async function verifyBranchAccess(userId: string, branchId: string) {
  /*
   * First check direct branch membership.
   */
  const { data: branchMember, error: branchMemberError } = await supabase
    .from("branch_members")
    .select(
      `
      branch_id,
      user_id,
      branches!inner (
        id,
        restaurant_id,
        is_active
      )
    `,
    )
    .eq("user_id", userId)
    .eq("branch_id", branchId)
    .maybeSingle();

  if (branchMemberError) {
    console.error("Branch membership lookup error:", branchMemberError);

    return {
      allowed: false,
      reason: "Unable to verify branch access",
    };
  }

  if (branchMember) {
    const branch = Array.isArray(branchMember.branches)
      ? branchMember.branches[0]
      : branchMember.branches;

    if (!branch) {
      return {
        allowed: false,
        reason: "Branch not found",
      };
    }

    if (!branch.is_active) {
      return {
        allowed: false,
        reason: "This branch is inactive",
      };
    }

    return {
      allowed: true,
      restaurantId: branch.restaurant_id,
    };
  }

  /*
   * Also allow restaurant members to access
   * their restaurant's active branch.
   */
  const { data: restaurantMember, error: restaurantMemberError } =
    await supabase
      .from("restaurant_members")
      .select(
        `
      restaurant_id,
      user_id
    `,
      )
      .eq("user_id", userId)
      .maybeSingle();

  if (restaurantMemberError) {
    console.error("Restaurant membership lookup error:", restaurantMemberError);

    return {
      allowed: false,
      reason: "Unable to verify restaurant access",
    };
  }

  if (!restaurantMember) {
    return {
      allowed: false,
      reason: "You do not have access to this branch",
    };
  }

  /*
   * Make sure this branch belongs to the
   * restaurant the user belongs to.
   */
  const { data: branch, error: branchError } = await supabase
    .from("branches")
    .select(
      `
      id,
      restaurant_id,
      is_active
    `,
    )
    .eq("id", branchId)
    .eq("restaurant_id", restaurantMember.restaurant_id)
    .maybeSingle();

  if (branchError) {
    console.error("Branch lookup error:", branchError);

    return {
      allowed: false,
      reason: "Unable to verify branch",
    };
  }

  if (!branch) {
    return {
      allowed: false,
      reason: "Branch not found or you do not have access",
    };
  }

  if (!branch.is_active) {
    return {
      allowed: false,
      reason: "This branch is inactive",
    };
  }

  return {
    allowed: true,
    restaurantId: branch.restaurant_id,
  };
}

/* -------------------------------------------------------------------------- */
/* Authorized table                                                            */
/* -------------------------------------------------------------------------- */

async function getAuthorizedTable(userId: string, tableId: string) {
  const { data: table, error } = await supabase
    .from("restaurant_tables")
    .select(
      `
      ${TABLE_SELECT},
      branches!inner (
        id,
        restaurant_id,
        is_active
      )
    `,
    )
    .eq("id", tableId)
    .maybeSingle();

  if (error) {
    console.error("Get table error:", error);

    return {
      table: null,
      allowed: false,
      reason: "Failed to fetch table",
    };
  }

  if (!table) {
    return {
      table: null,
      allowed: false,
      reason: "Table not found",
    };
  }

  const branch = Array.isArray(table.branches)
    ? table.branches[0]
    : table.branches;

  if (!branch) {
    return {
      table: null,
      allowed: false,
      reason: "Table branch not found",
    };
  }

  const access = await verifyBranchAccess(userId, branch.id);

  if (!access.allowed) {
    return {
      table: null,
      allowed: false,
      reason: access.reason,
    };
  }

  const { branches: _branches, ...cleanTable } = table as typeof table & {
    branches?: unknown;
  };

  return {
    table: cleanTable,
    allowed: true,
    reason: null,
    restaurantId: branch.restaurant_id,
    branchId: branch.id,
  };
}

/* -------------------------------------------------------------------------- */
/* Routes                                                                      */
/* -------------------------------------------------------------------------- */

export async function tablesRoutes(app: FastifyInstance) {
  /* ------------------------------------------------------------------------ */
  /* GET /tables                                                               */
  /* ------------------------------------------------------------------------ */

  app.get(
    "/tables",
    async (
      request: FastifyRequest<{
        Querystring: QueryString;
      }>,
      reply,
    ) => {
      try {
        const { user, error: authError } = await authenticate(request);

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: authError,
          });
        }

        const branchId = request.query.branch_id;

        if (!branchId) {
          return reply.code(400).send({
            success: false,
            message: "branch_id is required",
          });
        }

        const access = await verifyBranchAccess(user.id, branchId);

        if (!access.allowed) {
          return reply.code(403).send({
            success: false,
            message: access.reason,
          });
        }

        const { data, error } = await supabase
          .from("restaurant_tables")
          .select(TABLE_SELECT)
          .eq("branch_id", branchId)
          .order("table_number", {
            ascending: true,
          });

        if (error) {
          request.log.error(error, "Fetch tables error");

          return reply.code(500).send({
            success: false,
            message: "Failed to fetch tables",
          });
        }

        return reply.send({
          success: true,
          data: data ?? [],
        });
      } catch (error) {
        request.log.error(error, "GET /tables error");

        return reply.code(500).send({
          success: false,
          message: "Internal server error",
        });
      }
    },
  );

  /* ------------------------------------------------------------------------ */
  /* GET /tables/:id                                                           */
  /* ------------------------------------------------------------------------ */

  app.get(
    "/tables/:id",
    async (
      request: FastifyRequest<{
        Params: Params;
      }>,
      reply,
    ) => {
      try {
        const { user, error: authError } = await authenticate(request);

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: authError,
          });
        }

        const result = await getAuthorizedTable(user.id, request.params.id);

        if (!result.table) {
          return reply.code(404).send({
            success: false,
            message: result.reason,
          });
        }

        if (!result.allowed) {
          return reply.code(403).send({
            success: false,
            message: result.reason,
          });
        }

        return reply.send({
          success: true,
          data: result.table,
        });
      } catch (error) {
        request.log.error(error, "GET /tables/:id error");

        return reply.code(500).send({
          success: false,
          message: "Failed to fetch table",
        });
      }
    },
  );

  /* ------------------------------------------------------------------------ */
  /* POST /tables                                                              */
  /* ------------------------------------------------------------------------ */

  app.post(
    "/tables",
    async (
      request: FastifyRequest<{
        Body: CreateTableBody;
      }>,
      reply,
    ) => {
      try {
        const { user, error: authError } = await authenticate(request);

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: authError,
          });
        }

        const body = request.body ?? {};

        const branchId = body.branch_id;

        const tableNumber = body.table_number?.trim();

        const capacity = body.capacity ?? 4;

        const status = body.status ?? "available";

        if (!branchId) {
          return reply.code(400).send({
            success: false,
            message: "branch_id is required",
          });
        }

        if (!tableNumber) {
          return reply.code(400).send({
            success: false,
            message: "table_number is required",
          });
        }

        if (!Number.isInteger(capacity) || capacity < 1) {
          return reply.code(400).send({
            success: false,
            message: "capacity must be a positive integer",
          });
        }

        if (!VALID_STATUSES.includes(status)) {
          return reply.code(400).send({
            success: false,
            message: "Invalid table status",
          });
        }

        const layoutValidation = validateLayout(body);

        if (!layoutValidation.valid) {
          return reply.code(400).send({
            success: false,
            message: layoutValidation.message,
          });
        }

        const access = await verifyBranchAccess(user.id, branchId);

        if (!access.allowed) {
          return reply.code(403).send({
            success: false,
            message: access.reason,
          });
        }

        /*
         * Prevent duplicate table numbers
         * inside the same branch.
         */
        const { data: existingTable, error: existingError } = await supabase
          .from("restaurant_tables")
          .select("id")
          .eq("branch_id", branchId)
          .eq("table_number", tableNumber)
          .maybeSingle();

        if (existingError) {
          request.log.error(existingError, "Check duplicate table error");

          return reply.code(500).send({
            success: false,
            message: "Failed to validate table number",
          });
        }

        if (existingTable) {
          return reply.code(409).send({
            success: false,
            message: "A table with this number already exists in this branch",
          });
        }

        const insertPayload = {
          branch_id: branchId,
          table_number: tableNumber,
          capacity,
          status,

          section:
            body.section === undefined
              ? "Main floor"
              : (body.section?.trim() ?? null),

          shape: body.shape === undefined ? "square" : body.shape,

          position_x: body.position_x ?? null,

          position_y: body.position_y ?? null,

          width: body.width ?? null,

          height: body.height ?? null,
        };

        const { data, error } = await supabase
          .from("restaurant_tables")
          .insert(insertPayload)
          .select(TABLE_SELECT)
          .single();

        if (error) {
          request.log.error(error, "Create table error");

          return reply.code(500).send({
            success: false,
            message: "Failed to create table",
          });
        }

        return reply.code(201).send({
          success: true,
          message: "Table created successfully",
          data,
        });
      } catch (error) {
        request.log.error(error, "POST /tables error");

        return reply.code(500).send({
          success: false,
          message: "Internal server error",
        });
      }
    },
  );

  /* ------------------------------------------------------------------------ */
  /* PATCH /tables/:id                                                         */
  /* ------------------------------------------------------------------------ */

  app.patch(
    "/tables/:id",
    async (
      request: FastifyRequest<{
        Params: Params;
        Body: UpdateTableBody;
      }>,
      reply,
    ) => {
      try {
        const { user, error: authError } = await authenticate(request);

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: authError,
          });
        }

        const result = await getAuthorizedTable(user.id, request.params.id);

        if (!result.table) {
          return reply.code(404).send({
            success: false,
            message: result.reason,
          });
        }

        if (!result.allowed) {
          return reply.code(403).send({
            success: false,
            message: result.reason,
          });
        }

        const body = request.body ?? {};

        const updates: UpdateTableBody = {};

        if (body.table_number !== undefined) {
          const tableNumber = body.table_number.trim();

          if (!tableNumber) {
            return reply.code(400).send({
              success: false,
              message: "table_number cannot be empty",
            });
          }

          updates.table_number = tableNumber;
        }

        if (body.capacity !== undefined) {
          if (!Number.isInteger(body.capacity) || body.capacity < 1) {
            return reply.code(400).send({
              success: false,
              message: "capacity must be a positive integer",
            });
          }

          updates.capacity = body.capacity;
        }

        if (body.status !== undefined) {
          if (!VALID_STATUSES.includes(body.status)) {
            return reply.code(400).send({
              success: false,
              message: "Invalid table status",
            });
          }

          updates.status = body.status;
        }

        /*
         * Include layout fields only when
         * the client explicitly sends them.
         */
        const layoutFields: (keyof TableLayoutFields)[] = [
          "section",
          "shape",
          "position_x",
          "position_y",
          "width",
          "height",
        ];

        for (const field of layoutFields) {
          if (body[field] !== undefined) {
            if (field === "section") {
              updates.section = body.section?.trim() ?? null;
            } else if (field === "shape") {
              updates.shape = body.shape;
            } else if (field === "position_x") {
              updates.position_x = body.position_x;
            } else if (field === "position_y") {
              updates.position_y = body.position_y;
            } else if (field === "width") {
              updates.width = body.width;
            } else if (field === "height") {
              updates.height = body.height;
            }
          }
        }

        /*
         * Validate the resulting layout, not just
         * the partial values in this PATCH request.
         */
        const existingLayout: TableLayoutFields = {
          section: result.table.section,
          shape: result.table.shape,
          position_x: result.table.position_x,
          position_y: result.table.position_y,
          width: result.table.width,
          height: result.table.height,
        };

        const mergedLayout: TableLayoutFields = {
          ...existingLayout,
          ...Object.fromEntries(
            layoutFields
              .filter((field) => body[field] !== undefined)
              .map((field) => [
                field,
                field === "section"
                  ? (body.section?.trim() ?? null)
                  : body[field],
              ]),
          ),
        };

        const layoutValidation = validateLayout(mergedLayout);

        if (!layoutValidation.valid) {
          return reply.code(400).send({
            success: false,
            message: layoutValidation.message,
          });
        }

        if (Object.keys(updates).length === 0) {
          return reply.code(400).send({
            success: false,
            message: "No fields to update",
          });
        }

        /*
         * Check duplicate table number
         * if table number is being changed.
         */
        if (updates.table_number !== undefined) {
          const { data: duplicate, error: duplicateError } = await supabase
            .from("restaurant_tables")
            .select("id")
            .eq("branch_id", result.branchId)
            .eq("table_number", updates.table_number)
            .neq("id", result.table.id)
            .maybeSingle();

          if (duplicateError) {
            request.log.error(
              duplicateError,
              "Check duplicate table update error",
            );

            return reply.code(500).send({
              success: false,
              message: "Failed to validate table number",
            });
          }

          if (duplicate) {
            return reply.code(409).send({
              success: false,
              message: "A table with this number already exists in this branch",
            });
          }
        }

        const { data, error } = await supabase
          .from("restaurant_tables")
          .update({
            ...updates,
            updated_at: new Date().toISOString(),
          })
          .eq("id", result.table.id)
          .select(TABLE_SELECT)
          .single();

        if (error) {
          request.log.error(error, "Update table error");

          return reply.code(500).send({
            success: false,
            message: "Failed to update table",
          });
        }

        return reply.send({
          success: true,
          message: "Table updated successfully",
          data,
        });
      } catch (error) {
        request.log.error(error, "PATCH /tables/:id error");

        return reply.code(500).send({
          success: false,
          message: "Internal server error",
        });
      }
    },
  );

  /* ------------------------------------------------------------------------ */
  /* PATCH /tables/:id/status                                                  */
  /* ------------------------------------------------------------------------ */

  app.patch(
    "/tables/:id/status",
    async (
      request: FastifyRequest<{
        Params: Params;
        Body: {
          status?: TableStatus;
        };
      }>,
      reply,
    ) => {
      try {
        const { user, error: authError } = await authenticate(request);

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: authError,
          });
        }

        const result = await getAuthorizedTable(user.id, request.params.id);

        if (!result.table) {
          return reply.code(404).send({
            success: false,
            message: result.reason,
          });
        }

        if (!result.allowed) {
          return reply.code(403).send({
            success: false,
            message: result.reason,
          });
        }

        const status = request.body?.status;

        if (!status || !VALID_STATUSES.includes(status)) {
          return reply.code(400).send({
            success: false,
            message: "A valid table status is required",
          });
        }

        const { data, error } = await supabase
          .from("restaurant_tables")
          .update({
            status,
            updated_at: new Date().toISOString(),
          })
          .eq("id", request.params.id)
          .select(TABLE_SELECT)
          .single();

        if (error) {
          request.log.error(error, "Update table status error");

          return reply.code(500).send({
            success: false,
            message: "Failed to update table status",
          });
        }

        return reply.send({
          success: true,
          message: "Table status updated successfully",
          data,
        });
      } catch (error) {
        request.log.error(error, "PATCH /tables/:id/status error");

        return reply.code(500).send({
          success: false,
          message: "Internal server error",
        });
      }
    },
  );

  /* ------------------------------------------------------------------------ */
  /* POST /tables/:id/seat                                                     */
  /* ------------------------------------------------------------------------ */

  app.post(
    "/tables/:id/seat",
    async (
      request: FastifyRequest<{
        Params: Params;
        Body: SeatGuestsBody;
      }>,
      reply,
    ) => {
      try {
        const { user, error: authError } = await authenticate(request);

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: authError,
          });
        }

        const result = await getAuthorizedTable(user.id, request.params.id);

        if (!result.table) {
          return reply.code(404).send({
            success: false,
            message: result.reason,
          });
        }

        if (!result.allowed) {
          return reply.code(403).send({
            success: false,
            message: result.reason,
          });
        }

        const guests = Number(request.body?.guests);

        if (!Number.isInteger(guests) || guests < 1) {
          return reply.code(400).send({
            success: false,
            message: "guests must be a positive integer",
          });
        }

        if (guests > Number(result.table.capacity)) {
          return reply.code(400).send({
            success: false,
            message: `This table can seat a maximum of ${result.table.capacity} guests`,
          });
        }

        if (result.table.status === "out_of_service") {
          return reply.code(409).send({
            success: false,
            message: "This table is out of service",
          });
        }

        const { data, error } = await supabase
          .from("restaurant_tables")
          .update({
            status: "occupied",
            updated_at: new Date().toISOString(),
          })
          .eq("id", request.params.id)
          .select(TABLE_SELECT)
          .single();

        if (error) {
          request.log.error(error, "Seat guests error");

          return reply.code(500).send({
            success: false,
            message: "Failed to seat guests",
          });
        }

        return reply.send({
          success: true,
          message: `${guests} guest${guests === 1 ? "" : "s"} seated`,
          data,
        });
      } catch (error) {
        request.log.error(error, "POST /tables/:id/seat error");

        return reply.code(500).send({
          success: false,
          message: "Internal server error",
        });
      }
    },
  );

  /* ------------------------------------------------------------------------ */
  /* POST /tables/:id/start-order                                              */
  /* ------------------------------------------------------------------------ */

  /*
   * Original start-order implementation intentionally remains commented out.
   * No change to the existing order workflow.
   */

  //   "/tables/:id/start-order",
  //   async (
  //     request: FastifyRequest<{
  //       Params: Params;
  //     }>,
  //     reply,
  //   ) => {
  //     try {
  //       const {
  //         user,
  //         error: authError,
  //       } = await authenticate(request);
  //
  //       if (!user) {
  //         return reply.code(401).send({
  //           success: false,
  //           message: authError,
  //         });
  //       }
  //
  //       const result =
  //         await getAuthorizedTable(
  //           user.id,
  //           request.params.id,
  //         );
  //
  //       if (!result.table) {
  //         return reply.code(404).send({
  //           success: false,
  //           message: result.reason,
  //         });
  //       }
  //
  //       if (!result.allowed) {
  //         return reply.code(403).send({
  //           success: false,
  //           message: result.reason,
  //         });
  //       }
  //
  //       if (
  //         result.table.status === "occupied" ||
  //         result.table.status === "out_of_service" ||
  //         result.table.status === "cleaning"
  //       ) {
  //         return reply.code(409).send({
  //           success: false,
  //           message:
  //             "This table is not available for a new order",
  //         });
  //       }
  //
  //       const {
  //         data: existingOrder,
  //         error: existingOrderError,
  //       } = await supabase
  //         .from("orders")
  //         .select("id, order_number, status")
  //         .eq("table_id", result.table.id)
  //         .in("status", [...ACTIVE_ORDER_STATUSES])
  //         .limit(1)
  //         .maybeSingle();
  //
  //       if (existingOrderError) {
  //         request.log.error(
  //           existingOrderError,
  //           "Check existing table order error",
  //         );
  //
  //         return reply.code(500).send({
  //           success: false,
  //           message:
  //             "Failed to check existing orders",
  //         });
  //       }
  //
  //       if (existingOrder) {
  //         return reply.code(409).send({
  //           success: false,
  //           message:
  //             "This table already has an active order",
  //           data: {
  //             order_id: existingOrder.id,
  //             order_number: existingOrder.order_number,
  //             status: existingOrder.status,
  //           },
  //         });
  //       }
  //
  //       const {
  //         data: order,
  //         error: orderError,
  //       } = await supabase
  //         .from("orders")
  //         .insert({
  //           restaurant_id: result.restaurantId,
  //           branch_id: result.branchId,
  //           table_id: result.table.id,
  //           order_type: "dine_in",
  //           status: "pending",
  //           subtotal: 0,
  //           discount: 0,
  //           tax: 0,
  //           delivery_charge: 0,
  //           total: 0,
  //           created_by: user.id,
  //         })
  //         .select(`
  //           id,
  //           restaurant_id,
  //           branch_id,
  //           customer_id,
  //           table_id,
  //           order_number,
  //           order_type,
  //           status,
  //           subtotal,
  //           discount,
  //           tax,
  //           delivery_charge,
  //           total,
  //           notes,
  //           created_by,
  //           created_at,
  //           updated_at
  //         `)
  //         .single();
  //
  //       if (orderError || !order) {
  //         request.log.error(
  //           orderError,
  //           "Create order error",
  //         );
  //
  //         return reply.code(500).send({
  //           success: false,
  //           message: "Failed to start order",
  //         });
  //       }
  //
  //       const {
  //         data: updatedTable,
  //         error: tableUpdateError,
  //       } = await supabase
  //         .from("restaurant_tables")
  //         .update({
  //           status: "occupied",
  //           updated_at: new Date().toISOString(),
  //         })
  //         .eq("id", result.table.id)
  //         .eq("branch_id", result.branchId)
  //         .select(TABLE_SELECT)
  //         .single();
  //
  //       if (tableUpdateError || !updatedTable) {
  //         request.log.error(
  //           tableUpdateError,
  //           "Update table after order error",
  //         );
  //
  //         const { error: rollbackError } =
  //           await supabase
  //             .from("orders")
  //             .delete()
  //             .eq("id", order.id);
  //
  //         if (rollbackError) {
  //           request.log.error(
  //             rollbackError,
  //             "Rollback order error",
  //           );
  //         }
  //
  //         return reply.code(500).send({
  //           success: false,
  //           message:
  //             "Failed to update table status",
  //         });
  //       }
  //
  //       return reply.code(201).send({
  //         success: true,
  //         message:
  //           `Order #${order.order_number} started successfully`,
  //         data: {
  //           order,
  //           table: updatedTable,
  //         },
  //       });
  //     } catch (error) {
  //       request.log.error(
  //         error,
  //         "POST /tables/:id/start-order error",
  //       );
  //
  //       return reply.code(500).send({
  //         success: false,
  //         message: "Internal server error",
  //       });
  //     }
  //   },
  // );

  /* ------------------------------------------------------------------------ */
  /* GET /floor-objects                                                        */
  /* ------------------------------------------------------------------------ */

  app.get(
    "/floor-objects",
    async (
      request: FastifyRequest<{
        Querystring: QueryString;
      }>,
      reply,
    ) => {
      try {
        const { user, error: authError } = await authenticate(request);

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: authError,
          });
        }

        const branchId = request.query.branch_id;

        if (!branchId) {
          return reply.code(400).send({
            success: false,
            message: "branch_id is required",
          });
        }

        const access = await verifyBranchAccess(user.id, branchId);

        if (!access.allowed) {
          return reply.code(403).send({
            success: false,
            message: access.reason,
          });
        }

        const { data, error } = await supabase
          .from("restaurant_floor_objects")
          .select(FLOOR_OBJECT_SELECT)
          .eq("branch_id", branchId)
          .order("z_index", { ascending: true })
          .order("created_at", { ascending: true });

        if (error) {
          request.log.error(error, "Fetch floor objects error");
          return reply.code(500).send({
            success: false,
            message: "Failed to fetch floor objects",
          });
        }

        return reply.send({
          success: true,
          data: data ?? [],
        });
      } catch (error) {
        request.log.error(error, "GET /floor-objects error");
        return reply.code(500).send({
          success: false,
          message: "Internal server error",
        });
      }
    },
  );

  /* ------------------------------------------------------------------------ */
  /* POST /floor-objects                                                       */
  /* ------------------------------------------------------------------------ */

  app.post(
    "/floor-objects",
    async (
      request: FastifyRequest<{
        Body: FloorObjectBody & { branch_id?: string };
      }>,
      reply,
    ) => {
      try {
        const { user, error: authError } = await authenticate(request);

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: authError,
          });
        }

        const body = request.body ?? {};
        const branchId = body.branch_id;

        if (!branchId) {
          return reply.code(400).send({
            success: false,
            message: "branch_id is required",
          });
        }

        if (!body.object_type) {
          return reply.code(400).send({
            success: false,
            message: "object_type is required",
          });
        }

        const validationError = validateFloorObject(body);

        if (validationError) {
          return reply.code(400).send({
            success: false,
            message: validationError,
          });
        }

        const access = await verifyBranchAccess(user.id, branchId);

        if (!access.allowed) {
          return reply.code(403).send({
            success: false,
            message: access.reason,
          });
        }

        const { data, error } = await supabase
          .from("restaurant_floor_objects")
          .insert({
            branch_id: branchId,
            object_type: body.object_type,
            label: body.label ?? null,
            section: body.section?.trim() || "Main floor",
            position_x: body.position_x ?? 10,
            position_y: body.position_y ?? 10,
            width: body.width ?? 8,
            height: body.height ?? 8,
            rotation: body.rotation ?? 0,
            z_index: body.z_index ?? 1,
            properties: body.properties ?? {},
          })
          .select(FLOOR_OBJECT_SELECT)
          .single();

        if (error) {
          request.log.error(error, "Create floor object error");
          return reply.code(500).send({
            success: false,
            message: "Failed to create floor object",
          });
        }

        return reply.code(201).send({
          success: true,
          message: "Floor object created",
          data,
        });
      } catch (error) {
        request.log.error(error, "POST /floor-objects error");
        return reply.code(500).send({
          success: false,
          message: "Internal server error",
        });
      }
    },
  );

  /* ------------------------------------------------------------------------ */
  /* PATCH /floor-objects/:id                                                  */
  /* ------------------------------------------------------------------------ */

  app.patch(
    "/floor-objects/:id",
    async (
      request: FastifyRequest<{
        Params: FloorObjectParams;
        Body: FloorObjectBody;
      }>,
      reply,
    ) => {
      try {
        const { user, error: authError } = await authenticate(request);

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: authError,
          });
        }

        const { data: existing, error: fetchError } = await supabase
          .from("restaurant_floor_objects")
          .select(FLOOR_OBJECT_SELECT)
          .eq("id", request.params.id)
          .maybeSingle();

        if (fetchError) {
          request.log.error(fetchError, "Fetch floor object error");
          return reply.code(500).send({
            success: false,
            message: "Failed to fetch floor object",
          });
        }

        if (!existing) {
          return reply.code(404).send({
            success: false,
            message: "Floor object not found",
          });
        }

        const access = await verifyBranchAccess(user.id, existing.branch_id);

        if (!access.allowed) {
          return reply.code(403).send({
            success: false,
            message: access.reason,
          });
        }

        const body = request.body ?? {};

        const label =
          body.label === undefined
            ? existing.label
            : body.label?.trim() || null;

        const merged = {
          object_type: body.object_type ?? existing.object_type,
          label,
          section: body.section?.trim() ?? existing.section,
          position_x: body.position_x ?? Number(existing.position_x),
          position_y: body.position_y ?? Number(existing.position_y),
          width: body.width ?? Number(existing.width),
          height: body.height ?? Number(existing.height),
          rotation: body.rotation ?? Number(existing.rotation),
          z_index: body.z_index ?? existing.z_index,
          properties: body.properties ?? existing.properties,
        };

        const validationError = validateFloorObject(merged);

        if (validationError) {
          return reply.code(400).send({
            success: false,
            message: validationError,
          });
        }

        const { data, error } = await supabase
          .from("restaurant_floor_objects")
          .update({
            ...merged,

            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id)
          .eq("branch_id", existing.branch_id)
          .select(FLOOR_OBJECT_SELECT)
          .single();

        if (error) {
          request.log.error(error, "Update floor object error");
          return reply.code(500).send({
            success: false,
            message: "Failed to update floor object",
          });
        }

        return reply.send({
          success: true,
          message: "Floor object updated",
          data,
        });
      } catch (error) {
        request.log.error(error, "PATCH /floor-objects/:id error");
        return reply.code(500).send({
          success: false,
          message: "Internal server error",
        });
      }
    },
  );

  /* ------------------------------------------------------------------------ */
  /* DELETE /floor-objects/:id                                                 */
  /* ------------------------------------------------------------------------ */

  app.delete(
    "/floor-objects/:id",
    async (
      request: FastifyRequest<{
        Params: FloorObjectParams;
      }>,
      reply,
    ) => {
      try {
        const { user, error: authError } = await authenticate(request);

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: authError,
          });
        }

        const { data: existing, error: fetchError } = await supabase
          .from("restaurant_floor_objects")
          .select("id, branch_id")
          .eq("id", request.params.id)
          .maybeSingle();

        if (fetchError) {
          request.log.error(fetchError, "Fetch floor object error");
          return reply.code(500).send({
            success: false,
            message: "Failed to fetch floor object",
          });
        }

        if (!existing) {
          return reply.code(404).send({
            success: false,
            message: "Floor object not found",
          });
        }

        const access = await verifyBranchAccess(user.id, existing.branch_id);

        if (!access.allowed) {
          return reply.code(403).send({
            success: false,
            message: access.reason,
          });
        }

        const { error } = await supabase
          .from("restaurant_floor_objects")
          .delete()
          .eq("id", existing.id)
          .eq("branch_id", existing.branch_id);

        if (error) {
          request.log.error(error, "Delete floor object error");
          return reply.code(500).send({
            success: false,
            message: "Failed to delete floor object",
          });
        }

        return reply.send({
          success: true,
          message: "Floor object deleted",
          data: null,
        });
      } catch (error) {
        request.log.error(error, "DELETE /floor-objects/:id error");
        return reply.code(500).send({
          success: false,
          message: "Internal server error",
        });
      }
    },
  );

  /* ------------------------------------------------------------------------ */
  /* DELETE /tables/:id                                                        */
  /* ------------------------------------------------------------------------ */

  app.delete(
    "/tables/:id",
    async (
      request: FastifyRequest<{
        Params: Params;
      }>,
      reply,
    ) => {
      try {
        const { user, error: authError } = await authenticate(request);

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: authError,
          });
        }

        const result = await getAuthorizedTable(user.id, request.params.id);

        if (!result.table) {
          return reply.code(404).send({
            success: false,
            message: result.reason,
          });
        }

        if (!result.allowed) {
          return reply.code(403).send({
            success: false,
            message: result.reason,
          });
        }

        if (result.table.status === "occupied") {
          return reply.code(409).send({
            success: false,
            message: "Occupied tables cannot be deleted",
          });
        }

        /*
         * Preserve tables that have historical
         * orders so reporting doesn't break.
         */
        const { count, error: orderCheckError } = await supabase
          .from("orders")
          .select("id", {
            count: "exact",
            head: true,
          })
          .eq("table_id", result.table.id);

        if (orderCheckError) {
          request.log.error(orderCheckError, "Check table order history error");

          return reply.code(500).send({
            success: false,
            message: "Failed to check table order history",
          });
        }

        if ((count ?? 0) > 0) {
          return reply.code(409).send({
            success: false,
            message:
              "This table has order history and cannot be deleted. Mark it out of service instead.",
          });
        }

        const { error } = await supabase
          .from("restaurant_tables")
          .delete()
          .eq("id", result.table.id);

        if (error) {
          request.log.error(error, "Delete table error");

          return reply.code(500).send({
            success: false,
            message: "Failed to delete table",
          });
        }

        return reply.send({
          success: true,
          message: "Table deleted successfully",
          data: null,
        });
      } catch (error) {
        request.log.error(error, "DELETE /tables/:id error");

        return reply.code(500).send({
          success: false,
          message: "Internal server error",
        });
      }
    },
  );
}

/* -------------------------------------------------------------------------- */
/* Default export                                                              */
/* -------------------------------------------------------------------------- */

export default tablesRoutes;
