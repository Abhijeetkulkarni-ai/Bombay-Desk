import type {
  FastifyInstance,
  FastifyRequest,
} from "fastify";

import { createClient } from "@supabase/supabase-js";

import { env } from "../config/env.js";

/* -------------------------------------------------------------------------- */
/* Supabase                                                                    */
/* -------------------------------------------------------------------------- */

const supabase = createClient(
  env.supabaseUrl,
  env.supabaseServiceRoleKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);

/* -------------------------------------------------------------------------- */
/* Types                                                                       */
/* -------------------------------------------------------------------------- */

type TableStatus =
  | "available"
  | "occupied"
  | "reserved"
  | "cleaning"
  | "out_of_service";

type CreateTableBody = {
  branch_id?: string;
  table_number?: string;
  capacity?: number;
  status?: TableStatus;
};

type UpdateTableBody = {
  table_number?: string;
  capacity?: number;
  status?: TableStatus;
};

type SeatGuestsBody = {
  guests?: number;
};

type QueryString = {
  branch_id?: string;
};

type Params = {
  id: string;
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

/* -------------------------------------------------------------------------- */
/* Authentication                                                              */
/* -------------------------------------------------------------------------- */

function getBearerToken(
  request: FastifyRequest,
): string | null {
  const authorization =
    request.headers.authorization;

  if (!authorization) {
    return null;
  }

  const match =
    authorization.match(
      /^Bearer\s+(.+)$/i,
    );

  return match?.[1] ?? null;
}

async function authenticate(
  request: FastifyRequest,
) {
  const token =
    getBearerToken(request);

  if (!token) {
    return {
      user: null,
      error:
        "Authorization token required",
    };
  }

  const {
    data: { user },
    error,
  } =
    await supabase.auth.getUser(
      token,
    );

  if (error || !user) {
    return {
      user: null,
      error:
        "Invalid or expired session",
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

async function verifyBranchAccess(
  userId: string,
  branchId: string,
) {
  /*
   * First check direct branch membership.
   */
  const {
    data: branchMember,
    error: branchMemberError,
  } = await supabase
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
    console.error(
      "Branch membership lookup error:",
      branchMemberError,
    );

    return {
      allowed: false,
      reason:
        "Unable to verify branch access",
    };
  }

  if (branchMember) {
    const branch = Array.isArray(
      branchMember.branches,
    )
      ? branchMember.branches[0]
      : branchMember.branches;

    if (!branch) {
      return {
        allowed: false,
        reason:
          "Branch not found",
      };
    }

    if (!branch.is_active) {
      return {
        allowed: false,
        reason:
          "This branch is inactive",
      };
    }

    return {
      allowed: true,
      restaurantId:
        branch.restaurant_id,
    };
  }

  /*
   * Also allow restaurant members to access
   * their restaurant's active branch.
   */
  const {
    data: restaurantMember,
    error:
    restaurantMemberError,
  } = await supabase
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
    console.error(
      "Restaurant membership lookup error:",
      restaurantMemberError,
    );

    return {
      allowed: false,
      reason:
        "Unable to verify restaurant access",
    };
  }

  if (!restaurantMember) {
    return {
      allowed: false,
      reason:
        "You do not have access to this branch",
    };
  }

  /*
   * Make sure this branch belongs to the
   * restaurant the user belongs to.
   */
  const {
    data: branch,
    error: branchError,
  } = await supabase
    .from("branches")
    .select(
      `
        id,
        restaurant_id,
        is_active
      `,
    )
    .eq("id", branchId)
    .eq(
      "restaurant_id",
      restaurantMember.restaurant_id,
    )
    .maybeSingle();

  if (branchError) {
    console.error(
      "Branch lookup error:",
      branchError,
    );

    return {
      allowed: false,
      reason:
        "Unable to verify branch",
    };
  }

  if (!branch) {
    return {
      allowed: false,
      reason:
        "Branch not found or you do not have access",
    };
  }

  if (!branch.is_active) {
    return {
      allowed: false,
      reason:
        "This branch is inactive",
    };
  }

  return {
    allowed: true,
    restaurantId:
      branch.restaurant_id,
  };
}

/* -------------------------------------------------------------------------- */
/* Authorized table                                                            */
/* -------------------------------------------------------------------------- */

async function getAuthorizedTable(
  userId: string,
  tableId: string,
) {
  const {
    data: table,
    error,
  } = await supabase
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
    console.error(
      "Get table error:",
      error,
    );

    return {
      table: null,
      allowed: false,
      reason:
        "Failed to fetch table",
    };
  }

  if (!table) {
    return {
      table: null,
      allowed: false,
      reason: "Table not found",
    };
  }

  const branch = Array.isArray(
    table.branches,
  )
    ? table.branches[0]
    : table.branches;

  if (!branch) {
    return {
      table: null,
      allowed: false,
      reason:
        "Table branch not found",
    };
  }

  const access =
    await verifyBranchAccess(
      userId,
      branch.id,
    );

  if (!access.allowed) {
    return {
      table: null,
      allowed: false,
      reason:
        access.reason,
    };
  }

  const {
    branches: _branches,
    ...cleanTable
  } = table as typeof table & {
    branches?: unknown;
  };

  return {
    table: cleanTable,
    allowed: true,
    reason: null,
    restaurantId:
      branch.restaurant_id,
    branchId:
      branch.id,
  };
}

/* -------------------------------------------------------------------------- */
/* Routes                                                                      */
/* -------------------------------------------------------------------------- */

export async function tablesRoutes(
  app: FastifyInstance,
) {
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
        const {
          user,
          error: authError,
        } = await authenticate(
          request,
        );

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: authError,
          });
        }

        const branchId =
          request.query.branch_id;

        if (!branchId) {
          return reply.code(400).send({
            success: false,
            message:
              "branch_id is required",
          });
        }

        const access =
          await verifyBranchAccess(
            user.id,
            branchId,
          );

        if (!access.allowed) {
          return reply.code(403).send({
            success: false,
            message:
              access.reason,
          });
        }

        const {
          data,
          error,
        } = await supabase
          .from("restaurant_tables")
          .select(TABLE_SELECT)
          .eq(
            "branch_id",
            branchId,
          )
          .order(
            "table_number",
            {
              ascending: true,
            },
          );

        if (error) {
          request.log.error(
            error,
            "Fetch tables error",
          );

          return reply.code(500).send({
            success: false,
            message:
              "Failed to fetch tables",
          });
        }

        return reply.send({
          success: true,
          data: data ?? [],
        });
      } catch (error) {
        request.log.error(
          error,
          "GET /tables error",
        );

        return reply.code(500).send({
          success: false,
          message:
            "Internal server error",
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
        const {
          user,
          error: authError,
        } = await authenticate(
          request,
        );

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: authError,
          });
        }

        const result =
          await getAuthorizedTable(
            user.id,
            request.params.id,
          );

        if (!result.table) {
          return reply.code(404).send({
            success: false,
            message:
              result.reason,
          });
        }

        if (!result.allowed) {
          return reply.code(403).send({
            success: false,
            message:
              result.reason,
          });
        }

        return reply.send({
          success: true,
          data: result.table,
        });
      } catch (error) {
        request.log.error(
          error,
          "GET /tables/:id error",
        );

        return reply.code(500).send({
          success: false,
          message:
            "Failed to fetch table",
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
        const {
          user,
          error: authError,
        } = await authenticate(
          request,
        );

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: authError,
          });
        }

        const body =
          request.body ?? {};

        const branchId =
          body.branch_id;

        const tableNumber =
          body.table_number
            ?.trim();

        const capacity =
          body.capacity ?? 4;

        const status =
          body.status ??
          "available";

        if (!branchId) {
          return reply.code(400).send({
            success: false,
            message:
              "branch_id is required",
          });
        }

        if (!tableNumber) {
          return reply.code(400).send({
            success: false,
            message:
              "table_number is required",
          });
        }

        if (
          !Number.isInteger(
            capacity,
          ) ||
          capacity < 1
        ) {
          return reply.code(400).send({
            success: false,
            message:
              "capacity must be a positive integer",
          });
        }

        if (
          !VALID_STATUSES.includes(
            status,
          )
        ) {
          return reply.code(400).send({
            success: false,
            message:
              "Invalid table status",
          });
        }

        const access =
          await verifyBranchAccess(
            user.id,
            branchId,
          );

        if (!access.allowed) {
          return reply.code(403).send({
            success: false,
            message:
              access.reason,
          });
        }

        /*
         * Prevent duplicate table numbers
         * inside the same branch.
         */
        const {
          data: existingTable,
          error:
          existingError,
        } = await supabase
          .from("restaurant_tables")
          .select("id")
          .eq(
            "branch_id",
            branchId,
          )
          .eq(
            "table_number",
            tableNumber,
          )
          .maybeSingle();

        if (existingError) {
          request.log.error(
            existingError,
            "Check duplicate table error",
          );

          return reply.code(500).send({
            success: false,
            message:
              "Failed to validate table number",
          });
        }

        if (existingTable) {
          return reply.code(409).send({
            success: false,
            message:
              "A table with this number already exists in this branch",
          });
        }

        const {
          data,
          error,
        } = await supabase
          .from("restaurant_tables")
          .insert({
            branch_id:
              branchId,
            table_number:
              tableNumber,
            capacity,
            status,
          })
          .select(TABLE_SELECT)
          .single();

        if (error) {
          request.log.error(
            error,
            "Create table error",
          );

          return reply.code(500).send({
            success: false,
            message:
              "Failed to create table",
          });
        }

        return reply.code(201).send({
          success: true,
          message:
            "Table created successfully",
          data,
        });
      } catch (error) {
        request.log.error(
          error,
          "POST /tables error",
        );

        return reply.code(500).send({
          success: false,
          message:
            "Internal server error",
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
        const {
          user,
          error: authError,
        } = await authenticate(
          request,
        );

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: authError,
          });
        }

        const result =
          await getAuthorizedTable(
            user.id,
            request.params.id,
          );

        if (!result.table) {
          return reply.code(404).send({
            success: false,
            message:
              result.reason,
          });
        }

        if (!result.allowed) {
          return reply.code(403).send({
            success: false,
            message:
              result.reason,
          });
        }

        const body =
          request.body ?? {};

        const updates: UpdateTableBody =
          {};

        if (
          body.table_number !==
          undefined
        ) {
          const tableNumber =
            body.table_number.trim();

          if (!tableNumber) {
            return reply.code(400).send({
              success: false,
              message:
                "table_number cannot be empty",
            });
          }

          updates.table_number =
            tableNumber;
        }

        if (
          body.capacity !==
          undefined
        ) {
          if (
            !Number.isInteger(
              body.capacity,
            ) ||
            body.capacity < 1
          ) {
            return reply.code(400).send({
              success: false,
              message:
                "capacity must be a positive integer",
            });
          }

          updates.capacity =
            body.capacity;
        }

        if (
          body.status !==
          undefined
        ) {
          if (
            !VALID_STATUSES.includes(
              body.status,
            )
          ) {
            return reply.code(400).send({
              success: false,
              message:
                "Invalid table status",
            });
          }

          updates.status =
            body.status;
        }

        if (
          Object.keys(updates)
            .length === 0
        ) {
          return reply.code(400).send({
            success: false,
            message:
              "No fields to update",
          });
        }

        /*
         * Check duplicate table number
         * if table number is being changed.
         */
        if (
          updates.table_number !==
          undefined
        ) {
          const {
            data: duplicate,
            error:
            duplicateError,
          } = await supabase
            .from(
              "restaurant_tables",
            )
            .select("id")
            .eq(
              "branch_id",
              result.branchId,
            )
            .eq(
              "table_number",
              updates.table_number,
            )
            .neq(
              "id",
              result.table.id,
            )
            .maybeSingle();

          if (duplicateError) {
            request.log.error(
              duplicateError,
              "Check duplicate table update error",
            );

            return reply.code(500).send({
              success: false,
              message:
                "Failed to validate table number",
            });
          }

          if (duplicate) {
            return reply.code(409).send({
              success: false,
              message:
                "A table with this number already exists in this branch",
            });
          }
        }

        const {
          data,
          error,
        } = await supabase
          .from(
            "restaurant_tables",
          )
          .update({
            ...updates,
            updated_at:
              new Date().toISOString(),
          })
          .eq(
            "id",
            result.table.id,
          )
          .select(TABLE_SELECT)
          .single();

        if (error) {
          request.log.error(
            error,
            "Update table error",
          );

          return reply.code(500).send({
            success: false,
            message:
              "Failed to update table",
          });
        }

        return reply.send({
          success: true,
          message:
            "Table updated successfully",
          data,
        });
      } catch (error) {
        request.log.error(
          error,
          "PATCH /tables/:id error",
        );

        return reply.code(500).send({
          success: false,
          message:
            "Internal server error",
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
        const {
          user,
          error: authError,
        } = await authenticate(
          request,
        );

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: authError,
          });
        }

        const result =
          await getAuthorizedTable(
            user.id,
            request.params.id,
          );

        if (!result.table) {
          return reply.code(404).send({
            success: false,
            message:
              result.reason,
          });
        }

        if (!result.allowed) {
          return reply.code(403).send({
            success: false,
            message:
              result.reason,
          });
        }

        const status =
          request.body?.status;

        if (
          !status ||
          !VALID_STATUSES.includes(
            status,
          )
        ) {
          return reply.code(400).send({
            success: false,
            message:
              "A valid table status is required",
          });
        }

        const {
          data,
          error,
        } = await supabase
          .from(
            "restaurant_tables",
          )
          .update({
            status,
            updated_at:
              new Date().toISOString(),
          })
          .eq(
            "id",
            request.params.id,
          )
          .select(TABLE_SELECT)
          .single();

        if (error) {
          request.log.error(
            error,
            "Update table status error",
          );

          return reply.code(500).send({
            success: false,
            message:
              "Failed to update table status",
          });
        }

        return reply.send({
          success: true,
          message:
            "Table status updated successfully",
          data,
        });
      } catch (error) {
        request.log.error(
          error,
          "PATCH /tables/:id/status error",
        );

        return reply.code(500).send({
          success: false,
          message:
            "Internal server error",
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
        const {
          user,
          error: authError,
        } = await authenticate(
          request,
        );

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: authError,
          });
        }

        const result =
          await getAuthorizedTable(
            user.id,
            request.params.id,
          );

        if (!result.table) {
          return reply.code(404).send({
            success: false,
            message:
              result.reason,
          });
        }

        if (!result.allowed) {
          return reply.code(403).send({
            success: false,
            message:
              result.reason,
          });
        }

        const guests =
          Number(
            request.body?.guests,
          );

        if (
          !Number.isInteger(
            guests,
          ) ||
          guests < 1
        ) {
          return reply.code(400).send({
            success: false,
            message:
              "guests must be a positive integer",
          });
        }

        if (
          guests >
          Number(
            result.table.capacity,
          )
        ) {
          return reply.code(400).send({
            success: false,
            message:
              `This table can seat a maximum of ${result.table.capacity} guests`,
          });
        }

        if (
          result.table.status ===
          "out_of_service"
        ) {
          return reply.code(409).send({
            success: false,
            message:
              "This table is out of service",
          });
        }

        const {
          data,
          error,
        } = await supabase
          .from(
            "restaurant_tables",
          )
          .update({
            status:
              "occupied",
            updated_at:
              new Date().toISOString(),
          })
          .eq(
            "id",
            request.params.id,
          )
          .select(TABLE_SELECT)
          .single();

        if (error) {
          request.log.error(
            error,
            "Seat guests error",
          );

          return reply.code(500).send({
            success: false,
            message:
              "Failed to seat guests",
          });
        }

        return reply.send({
          success: true,
          message:
            `${guests} guest${guests === 1 ? "" : "s"} seated`,
          data,
        });
      } catch (error) {
        request.log.error(
          error,
          "POST /tables/:id/seat error",
        );

        return reply.code(500).send({
          success: false,
          message:
            "Internal server error",
        });
      }
    },
  );

  /* ------------------------------------------------------------------------ */
  /* POST /tables/:id/start-order                                              */
  /* ------------------------------------------------------------------------ */

 
  //   "/tables/:id/start-order",
  //   async (
  //     request: FastifyRequest<{
  //       Params: Params;
  //     }>,
  //     reply,
  //   ) => {
  //     try {
  //       /* ------------------------------------------------------------------ */
  //       /* Authentication                                                       */
  //       /* ------------------------------------------------------------------ */

  //       const {
  //         user,
  //         error: authError,
  //       } = await authenticate(
  //         request,
  //       );

  //       if (!user) {
  //         return reply.code(401).send({
  //           success: false,
  //           message: authError,
  //         });
  //       }

  //       /* ------------------------------------------------------------------ */
  //       /* Verify table + branch access                                        */
  //       /* ------------------------------------------------------------------ */

  //       const result =
  //         await getAuthorizedTable(
  //           user.id,
  //           request.params.id,
  //         );

  //       if (!result.table) {
  //         return reply.code(404).send({
  //           success: false,
  //           message:
  //             result.reason,
  //         });
  //       }

  //       if (!result.allowed) {
  //         return reply.code(403).send({
  //           success: false,
  //           message:
  //             result.reason,
  //         });
  //       }

  //       /* ------------------------------------------------------------------ */
  //       /* Validate table status                                               */
  //       /* ------------------------------------------------------------------ */

  //       if (
  //         result.table.status ===
  //         "occupied"
  //       ) {
  //         return reply.code(409).send({
  //           success: false,
  //           message:
  //             "This table already has an active order",
  //         });
  //       }

  //       if (
  //         result.table.status ===
  //         "out_of_service"
  //       ) {
  //         return reply.code(409).send({
  //           success: false,
  //           message:
  //             "This table is out of service",
  //         });
  //       }

  //       if (
  //         result.table.status ===
  //         "cleaning"
  //       ) {
  //         return reply.code(409).send({
  //           success: false,
  //           message:
  //             "This table needs to be cleaned first",
  //         });
  //       }

  //       /* ------------------------------------------------------------------ */
  //       /* Check existing active order                                         */
  //       /* ------------------------------------------------------------------ */

  //       const {
  //         data: existingOrder,
  //         error:
  //         existingOrderError,
  //       } = await supabase
  //         .from("orders")
  //         .select(
  //           "id, order_number, status",
  //         )
  //         .eq(
  //           "table_id",
  //           result.table.id,
  //         )
  //         .in(
  //           "status",
  //           [
  //             ...ACTIVE_ORDER_STATUSES,
  //           ],
  //         )
  //         .limit(1)
  //         .maybeSingle();

  //       if (existingOrderError) {
  //         request.log.error(
  //           existingOrderError,
  //           "Check existing table order error",
  //         );

  //         return reply.code(500).send({
  //           success: false,
  //           message:
  //             "Failed to check existing orders",
  //           error:
  //             process.env.NODE_ENV !==
  //               "production"
  //               ? existingOrderError.message
  //               : undefined,
  //         });
  //       }

  //       if (existingOrder) {
  //         return reply.code(409).send({
  //           success: false,
  //           message:
  //             "This table already has an active order",
  //           data: {
  //             order_id:
  //               existingOrder.id,
  //             order_number:
  //               existingOrder.order_number,
  //             status:
  //               existingOrder.status,
  //           },
  //         });
  //       }

  //       /*
  //        * order_number is GENERATED ALWAYS AS IDENTITY in PostgreSQL.
  //        *
  //        * IMPORTANT:
  //        * Do NOT call get_next_order_number() and do NOT send
  //        * order_number in the INSERT. PostgreSQL generates it.
  //        */

  //       /* ------------------------------------------------------------------ */
  //       /* Create order                                                        */
  //       /* ------------------------------------------------------------------ */

  //       const {
  //         data: order,
  //         error: orderError,
  //       } = await supabase
  //         .from("orders")
  //         .insert({
  //           restaurant_id:
  //             result.restaurantId,

  //           branch_id:
  //             result.branchId,

  //           table_id:
  //             result.table.id,

  //           /*
  //            * Valid values from your
  //            * order_type enum:
  //            *
  //            * dine_in
  //            * takeaway
  //            * delivery
  //            */
  //           order_type:
  //             "dine_in",

  //           /*
  //            * Valid values from your
  //            * order_status enum:
  //            *
  //            * pending
  //            * confirmed
  //            * preparing
  //            * ready
  //            * served
  //            * completed
  //            * cancelled
  //            */
  //           status:
  //             "pending",

  //           subtotal: 0,
  //           discount: 0,
  //           tax: 0,
  //           delivery_charge: 0,
  //           total: 0,

  //           created_by:
  //             user.id,
  //         })
  //         .select(
  //           `
  //             id,
  //             restaurant_id,
  //             branch_id,
  //             customer_id,
  //             table_id,
  //             order_number,
  //             order_type,
  //             status,
  //             subtotal,
  //             discount,
  //             tax,
  //             delivery_charge,
  //             total,
  //             notes,
  //             created_by,
  //             created_at,
  //             updated_at
  //           `,
  //         )
  //         .single();

  //       if (orderError) {
  //         /*
  //          * IMPORTANT:
  //          * Log the complete Supabase error so
  //          * the real database problem is visible
  //          * in the backend terminal.
  //          */
  //         request.log.error(
  //           {
  //             message:
  //               orderError.message,
  //             details:
  //               orderError.details,
  //             hint:
  //               orderError.hint,
  //             code:
  //               orderError.code,
  //           },
  //           "Create order error",
  //         );

  //         return reply.code(500).send({
  //           success: false,
  //           message:
  //             "Failed to start order",
  //           error:
  //             process.env.NODE_ENV !==
  //               "production"
  //               ? {
  //                 message:
  //                   orderError.message,
  //                 details:
  //                   orderError.details,
  //                 hint:
  //                   orderError.hint,
  //                 code:
  //                   orderError.code,
  //               }
  //               : undefined,
  //         });
  //       }

  //       if (!order) {
  //         request.log.error(
  //           "Order insert returned no order",
  //         );

  //         return reply.code(500).send({
  //           success: false,
  //           message:
  //             "Order was not created",
  //         });
  //       }

  //       /* ------------------------------------------------------------------ */
  //       /* Occupy table                                                       */
  //       /* ------------------------------------------------------------------ */

  //       const {
  //         data: updatedTable,
  //         error:
  //         tableUpdateError,
  //       } = await supabase
  //         .from(
  //           "restaurant_tables",
  //         )
  //         .update({
  //           status:
  //             "occupied",
  //           updated_at:
  //             new Date().toISOString(),
  //         })
  //         .eq(
  //           "id",
  //           result.table.id,
  //         )
  //         .eq(
  //           "branch_id",
  //           result.branchId,
  //         )
  //         .select(TABLE_SELECT)
  //         .single();

  //       if (tableUpdateError) {
  //         request.log.error(
  //           tableUpdateError,
  //           "Update table after order error",
  //         );

  //         /*
  //          * Best-effort rollback.
  //          */
  //         const {
  //           error:
  //           rollbackError,
  //         } = await supabase
  //           .from("orders")
  //           .delete()
  //           .eq(
  //             "id",
  //             order.id,
  //           );

  //         if (rollbackError) {
  //           request.log.error(
  //             rollbackError,
  //             "Rollback order error",
  //           );
  //         }

  //         return reply.code(500).send({
  //           success: false,
  //           message:
  //             "Failed to update table status",
  //           error:
  //             process.env.NODE_ENV !==
  //               "production"
  //               ? {
  //                 message:
  //                   tableUpdateError.message,
  //                 details:
  //                   tableUpdateError.details,
  //                 hint:
  //                   tableUpdateError.hint,
  //                 code:
  //                   tableUpdateError.code,
  //               }
  //               : undefined,
  //         });
  //       }

  //       if (!updatedTable) {
  //         request.log.error(
  //           "Table update returned no table",
  //         );

  //         await supabase
  //           .from("orders")
  //           .delete()
  //           .eq(
  //             "id",
  //             order.id,
  //           );

  //         return reply.code(500).send({
  //           success: false,
  //           message:
  //             "Failed to update table status",
  //         });
  //       }

  //       /* ------------------------------------------------------------------ */
  //       /* Success                                                             */
  //       /* ------------------------------------------------------------------ */

  //       return reply.code(201).send({
  //         success: true,
  //         message:
  //           `Order #${order.order_number} started successfully`,
  //         data: {
  //           order,
  //           table:
  //             updatedTable,
  //         },
  //       });
  //     } catch (error) {
  //       request.log.error(
  //         error,
  //         "POST /tables/:id/start-order error",
  //       );

  //       return reply.code(500).send({
  //         success: false,
  //         message:
  //           "Internal server error",
  //         error:
  //           process.env.NODE_ENV !==
  //             "production"
  //             ? error instanceof Error
  //               ? error.message
  //               : String(error)
  //             : undefined,
  //       });
  //     }
  //   },
  // );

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
        const {
          user,
          error: authError,
        } = await authenticate(
          request,
        );

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: authError,
          });
        }

        const result =
          await getAuthorizedTable(
            user.id,
            request.params.id,
          );

        if (!result.table) {
          return reply.code(404).send({
            success: false,
            message:
              result.reason,
          });
        }

        if (!result.allowed) {
          return reply.code(403).send({
            success: false,
            message:
              result.reason,
          });
        }

        if (
          result.table.status ===
          "occupied"
        ) {
          return reply.code(409).send({
            success: false,
            message:
              "Occupied tables cannot be deleted",
          });
        }

        /*
         * Preserve tables that have historical
         * orders so reporting doesn't break.
         */
        const {
          count,
          error:
          orderCheckError,
        } = await supabase
          .from("orders")
          .select("id", {
            count: "exact",
            head: true,
          })
          .eq(
            "table_id",
            result.table.id,
          );

        if (orderCheckError) {
          request.log.error(
            orderCheckError,
            "Check table order history error",
          );

          return reply.code(500).send({
            success: false,
            message:
              "Failed to check table order history",
          });
        }

        if (
          (count ?? 0) > 0
        ) {
          return reply.code(409).send({
            success: false,
            message:
              "This table has order history and cannot be deleted. Mark it out of service instead.",
          });
        }

        const {
          error,
        } = await supabase
          .from(
            "restaurant_tables",
          )
          .delete()
          .eq(
            "id",
            result.table.id,
          );

        if (error) {
          request.log.error(
            error,
            "Delete table error",
          );

          return reply.code(500).send({
            success: false,
            message:
              "Failed to delete table",
          });
        }

        return reply.send({
          success: true,
          message:
            "Table deleted successfully",
          data: null,
        });
      } catch (error) {
        request.log.error(
          error,
          "DELETE /tables/:id error",
        );

        return reply.code(500).send({
          success: false,
          message:
            "Internal server error",
        });
      }
    },
  );
}

/* -------------------------------------------------------------------------- */
/* Default export                                                              */
/* -------------------------------------------------------------------------- */

export default tablesRoutes;