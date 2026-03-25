/* eslint-disable */
/** auto generated, do not edit */
import { pgTable, uniqueIndex, index, pgPolicy, uuid, varchar, text, integer, jsonb, customType } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

export const userProfile = customType<{
  data: string;
  driverData: string;
}>({
  dataType() {
    return 'user_profile';
  },
  toDriver(value: string) {
    return sql`ROW(${value})::user_profile`;
  },
  fromDriver(value: string) {
    const [userId] = value.slice(1, -1).split(',');
    return userId.trim();
  },
});

export type FileAttachment = {
  bucket_id: string;
  file_path: string;
};

export const fileAttachment = customType<{
  data: FileAttachment;
  driverData: string;
}>({
  dataType() {
    return 'file_attachment';
  },
  toDriver(value: FileAttachment) {
    return sql`ROW(${value.bucket_id},${value.file_path})::file_attachment`;
  },
  fromDriver(value: string): FileAttachment {
    const [bucketId, filePath] = value.slice(1, -1).split(',');
    return { bucket_id: bucketId.trim(), file_path: filePath.trim() };
  },
});

/** Escape single quotes in SQL string literals */
function escapeLiteral(str: string): string {
  return `'${str.replace(/'/g, "''")}'`;
}

export const userProfileArray = customType<{
  data: string[];
  driverData: string;
}>({
  dataType() {
    return 'user_profile[]';
  },
  toDriver(value: string[]) {
    if (!value || value.length === 0) {
      return sql`'{}'::user_profile[]`;
    }
    const elements = value.map(id => `ROW(${escapeLiteral(id)})::user_profile`).join(',');
    return sql.raw(`ARRAY[${elements}]::user_profile[]`);
  },
  fromDriver(value: string): string[] {
    if (!value || value === '{}') return [];
    const inner = value.slice(1, -1);
    const matches = inner.match(/\([^)]*\)/g) || [];
    return matches.map(m => m.slice(1, -1).split(',')[0].trim());
  },
});

export const fileAttachmentArray = customType<{
  data: FileAttachment[];
  driverData: string;
}>({
  dataType() {
    return 'file_attachment[]';
  },
  toDriver(value: FileAttachment[]) {
    if (!value || value.length === 0) {
      return sql`'{}'::file_attachment[]`;
    }
    const elements = value.map(f =>
      `ROW(${escapeLiteral(f.bucket_id)},${escapeLiteral(f.file_path)})::file_attachment`
    ).join(',');
    return sql.raw(`ARRAY[${elements}]::file_attachment[]`);
  },
  fromDriver(value: string): FileAttachment[] {
    if (!value || value === '{}') return [];
    const inner = value.slice(1, -1);
    const matches = inner.match(/\([^)]*\)/g) || [];
    return matches.map(m => {
      const [bucketId, filePath] = m.slice(1, -1).split(',');
      return { bucket_id: bucketId.trim(), file_path: filePath.trim() };
    });
  },
});

export const customTimestamptz = customType<{
  data: Date;
  driverData: string;
  config: { precision?: number};
}>({
  dataType(config) {
    const precision = typeof config?.precision !== 'undefined'
      ? ` (${config.precision})`
      : '';
    return `timestamptz${precision}`;
  },
  toDriver(value: Date | string | number){
    if(value == null) return value as any;
    if (typeof value === 'number') {
      return new Date(value).toISOString();
    }
    if(typeof value === 'string') {
      return value;
    }
    if (value instanceof Date) {
      return value.toISOString();
    }
    throw new Error('Invalid timestamp value');
  },
  fromDriver(value: string | Date): Date {
    if(value instanceof Date) return value;
    return new Date(value);
  },
});

export const transportBatch = pgTable("transport_batch", {
  id: uuid().defaultRandom().notNull(),
  batchNo: varchar("batch_no", { length: 255 }).notNull(),
  name: varchar({ length: 255 }).notNull(),
  currentNodeId: uuid("current_node_id"),
  status: varchar({ length: 255 }).default('pending').notNull(),
  creator: userProfile("creator"),
  remark: text(),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz('_created_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by"),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz('_updated_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by"),
}, (table) => [
  uniqueIndex("idx_transport_batch_batch_no").using("btree", table.batchNo.asc().nullsLast().op("text_ops")),
  index("idx_transport_batch_creator").using("btree", sql`((creator).user_id)`),
  index("idx_transport_batch_status").using("btree", table.status.asc().nullsLast().op("text_ops")),
  pgPolicy("修改本人数据", { as: "permissive", for: "all", to: ["authenticated_workspace_aadjvz7ee2q3w"], using: sql`((current_setting('app.user_id'::text) = ANY (ARRAY[]::text[])) AND (current_setting('app.user_id'::text) = (_created_by)::text))` }),
  pgPolicy("查看全部数据", { as: "permissive", for: "select", to: ["anon_workspace_aadjvz7ee2q3w", "authenticated_workspace_aadjvz7ee2q3w"] }),
  pgPolicy("修改全部数据", { as: "permissive", for: "all", to: ["authenticated_workspace_aadjvz7ee2q3w"] }),
  pgPolicy("service_role_bypass_policy", { as: "permissive", for: "all", to: ["service_role_workspace_aadjvz7ee2q3w"] }),
]);

export const transportNode = pgTable("transport_node", {
  id: uuid().defaultRandom().notNull(),
  batchId: uuid("batch_id").notNull(),
  nodeName: varchar("node_name", { length: 255 }).notNull(),
  nodeOrder: integer("node_order").notNull(),
  status: varchar({ length: 255 }).default('pending').notNull(),
  enteredAt: customTimestamptz('entered_at').default(sql`CURRENT_TIMESTAMP`),
  completedAt: customTimestamptz('completed_at'),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz('_created_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by"),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz('_updated_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by"),
}, (table) => [
  index("idx_transport_node_batch_id").using("btree", table.batchId.asc().nullsLast().op("uuid_ops")),
  uniqueIndex("idx_transport_node_batch_order").using("btree", table.batchId.asc().nullsLast().op("int4_ops"), table.nodeOrder.asc().nullsLast().op("int4_ops")),
  index("idx_transport_node_status").using("btree", table.status.asc().nullsLast().op("text_ops")),
  pgPolicy("修改本人数据", { as: "permissive", for: "all", to: ["authenticated_workspace_aadjvz7ee2q3w"], using: sql`((current_setting('app.user_id'::text) = ANY (ARRAY[]::text[])) AND (current_setting('app.user_id'::text) = (_created_by)::text))` }),
  pgPolicy("查看全部数据", { as: "permissive", for: "select", to: ["anon_workspace_aadjvz7ee2q3w", "authenticated_workspace_aadjvz7ee2q3w"] }),
  pgPolicy("修改全部数据", { as: "permissive", for: "all", to: ["authenticated_workspace_aadjvz7ee2q3w"] }),
  pgPolicy("service_role_bypass_policy", { as: "permissive", for: "all", to: ["service_role_workspace_aadjvz7ee2q3w"] }),
]);

export const cargoItem = pgTable("cargo_item", {
  id: uuid().defaultRandom().notNull(),
  batchId: uuid("batch_id").notNull(),
  nodeId: uuid("node_id").notNull(),
  cargoName: varchar("cargo_name", { length: 255 }).notNull(),
  specification: varchar({ length: 255 }),
  quantity: integer().default(1).notNull(),
  photoUrl: fileAttachmentArray("photo_url"),
  checkStatus: varchar("check_status", { length: 255 }).default('pending').notNull(),
  checkRemark: text("check_remark"),
  checkedBy: userProfile("checked_by"),
  checkedAt: customTimestamptz('checked_at'),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz('_created_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by"),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz('_updated_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by"),
  checkPhotoUrl: fileAttachment("check_photo_url"),
  similarityScore: integer("similarity_score"),
}, (table) => [
  index("idx_cargo_item_batch_id").using("btree", table.batchId.asc().nullsLast().op("uuid_ops")),
  index("idx_cargo_item_check_status").using("btree", table.checkStatus.asc().nullsLast().op("text_ops")),
  index("idx_cargo_item_checked_by").using("btree", sql`((checked_by).user_id)`),
  index("idx_cargo_item_node_id").using("btree", table.nodeId.asc().nullsLast().op("uuid_ops")),
  pgPolicy("修改本人数据", { as: "permissive", for: "all", to: ["authenticated_workspace_aadjvz7ee2q3w"], using: sql`((current_setting('app.user_id'::text) = ANY (ARRAY[]::text[])) AND (current_setting('app.user_id'::text) = (_created_by)::text))` }),
  pgPolicy("查看全部数据", { as: "permissive", for: "select", to: ["anon_workspace_aadjvz7ee2q3w", "authenticated_workspace_aadjvz7ee2q3w"] }),
  pgPolicy("修改全部数据", { as: "permissive", for: "all", to: ["authenticated_workspace_aadjvz7ee2q3w"] }),
  pgPolicy("service_role_bypass_policy", { as: "permissive", for: "all", to: ["service_role_workspace_aadjvz7ee2q3w"] }),
]);

export const checkRecord = pgTable("check_record", {
  id: uuid().defaultRandom().notNull(),
  batchId: uuid("batch_id").notNull(),
  nodeId: uuid("node_id").notNull(),
  cargoId: uuid("cargo_id").notNull(),
  checkStatus: varchar("check_status", { length: 255 }).notNull(),
  checkRemark: text("check_remark"),
  checkedBy: userProfile("checked_by"),
  checkedAt: customTimestamptz('checked_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz('_created_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by"),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz('_updated_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by"),
  checkPhotoUrl: fileAttachment("check_photo_url"),
  similarityScore: integer("similarity_score"),
  location: jsonb(),
}, (table) => [
  index("idx_check_record_batch_id").using("btree", table.batchId.asc().nullsLast().op("uuid_ops")),
  index("idx_check_record_cargo_id").using("btree", table.cargoId.asc().nullsLast().op("uuid_ops")),
  index("idx_check_record_checked_at").using("btree", table.checkedAt.asc().nullsLast().op("timestamptz_ops")),
  index("idx_check_record_node_id").using("btree", table.nodeId.asc().nullsLast().op("uuid_ops")),
  pgPolicy("修改本人数据", { as: "permissive", for: "all", to: ["authenticated_workspace_aadjvz7ee2q3w"], using: sql`((current_setting('app.user_id'::text) = ANY (ARRAY[]::text[])) AND (current_setting('app.user_id'::text) = (_created_by)::text))` }),
  pgPolicy("查看全部数据", { as: "permissive", for: "select", to: ["anon_workspace_aadjvz7ee2q3w", "authenticated_workspace_aadjvz7ee2q3w"] }),
  pgPolicy("修改全部数据", { as: "permissive", for: "all", to: ["authenticated_workspace_aadjvz7ee2q3w"] }),
  pgPolicy("service_role_bypass_policy", { as: "permissive", for: "all", to: ["service_role_workspace_aadjvz7ee2q3w"] }),
]);

// table aliases
export const cargoItemTable = cargoItem;
export const checkRecordTable = checkRecord;
export const transportBatchTable = transportBatch;
export const transportNodeTable = transportNode;
