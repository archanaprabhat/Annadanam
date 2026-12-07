/**
 * Local database test runner.
 *
 * It starts a disposable PostGIS container, creates the small pieces of
 * Supabase's auth/storage schemas that the migrations reference, runs every
 * migration, then runs the fixed-date nearby tests and the RLS security checks.
 *
 * Usage: pnpm test:db
 * Requires Docker. No Supabase project or real credentials are used.
 */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "pg";

const root = process.cwd();
const containerName = `fff-db-test-${Date.now()}`;
const adminId = "00000000-0000-4000-8000-000000000001";
const user1Id = "00000000-0000-4000-8000-000000000002";
const user2Id = "00000000-0000-4000-8000-000000000003";

function docker(args: string[], quiet = false): string {
  const output = execFileSync("docker", args, {
    encoding: "utf8",
    stdio: quiet ? ["ignore", "pipe", "pipe"] : ["ignore", "pipe", "pipe"],
  });
  return output.trim();
}

async function waitForPostgres(port: number): Promise<Client> {
  const deadline = Date.now() + 120_000;
  let lastError: unknown;
  while (Date.now() < deadline) {
    const client = new Client({
      host: "127.0.0.1",
      port,
      user: "postgres",
      password: "postgres",
      database: "postgres",
    });
    try {
      await client.connect();
      return client;
    } catch (error) {
      lastError = error;
      await client.end().catch(() => undefined);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  throw new Error(`Postgres did not become ready: ${String(lastError)}`);
}

type QueryResult = { ok: true; rows: Record<string, unknown>[] } | { ok: false; message: string };

async function asUser(
  client: Client,
  role: "anon" | "authenticated",
  userId: string | null,
  sql: string,
  params: unknown[] = [],
): Promise<QueryResult> {
  try {
    await client.query("begin");
    await client.query("select set_config('request.jwt.claim.sub', $1, true)", [userId ?? ""]);
    await client.query("select set_config('request.jwt.claim.role', $1, true)", [role]);
    await client.query(`set local role ${role}`);
    const result = await client.query(sql, params);
    await client.query("commit");
    return { ok: true, rows: result.rows };
  } catch (error) {
    await client.query("rollback").catch(() => undefined);
    return { ok: false, message: error instanceof Error ? error.message : String(error) };
  }
}

function expect(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

async function main(): Promise<void> {
  let containerStarted = false;
  let client: Client | undefined;
  try {
    docker([
      "run",
      "--rm",
      "-d",
      "--name",
      containerName,
      "-e",
      "POSTGRES_PASSWORD=postgres",
      "-e",
      "POSTGRES_USER=postgres",
      "-e",
      "POSTGRES_DB=postgres",
      "-p",
      "127.0.0.1::5432",
      "postgis/postgis:15-3.4",
    ]);
    containerStarted = true;

    const mapping = docker(["port", containerName, "5432/tcp"]);
    const port = Number(mapping.split(":").pop());
    if (!Number.isFinite(port)) throw new Error(`Could not read Docker port: ${mapping}`);

    client = await waitForPostgres(port);

    await client.query(`
      create role anon nologin;
      create role authenticated nologin;

      create schema auth;
      create table auth.users (id uuid primary key, email text);
      insert into auth.users (id, email) values
        ('${adminId}', 'admin@example.test'),
        ('${user1Id}', 'user1@example.test'),
        ('${user2Id}', 'user2@example.test');

      create or replace function auth.uid() returns uuid
      language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      create or replace function auth.role() returns text
      language sql stable as $$
        select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'anon')
      $$;

      create schema storage;
      create table storage.buckets (
        id text primary key,
        name text not null,
        public boolean not null default false,
        file_size_limit bigint,
        allowed_mime_types text[]
      );
      create table storage.objects (
        id uuid primary key default gen_random_uuid(),
        bucket_id text not null references storage.buckets(id),
        name text not null,
        owner uuid
      );
      alter table storage.objects enable row level security;
      grant usage on schema auth to anon, authenticated;
      grant usage on schema storage to anon, authenticated;
      grant execute on function auth.uid() to anon, authenticated;
      grant execute on function auth.role() to anon, authenticated;
      grant select on storage.objects to anon, authenticated;
      grant insert, delete on storage.objects to authenticated;
    `);

    console.log("Container ready. Applying migrations...");
    const migrationsDir = join(root, "supabase", "migrations");
    for (const file of readdirSync(migrationsDir).filter((name) => name.endsWith(".sql")).sort()) {
      const sql = readFileSync(join(migrationsDir, file), "utf8");
      await client.query(sql);
      console.log(`  applied ${file}`);
    }

    console.log("Running fixed-date nearby tests...");
    await client.query(readFileSync(join(root, "supabase", "tests", "nearby.test.sql"), "utf8"));
    console.log("  nearby tests passed (10/10)");

    console.log("Running security checks...");
    await client.query("insert into admins (user_id) values ($1)", [adminId]);

    const anonInsertSpot = await asUser(
      client,
      "anon",
      null,
      "insert into spots (slug, name_ml, district) values ('anon-hack', 'hack', 'Kannur')",
    );
    expect(!anonInsertSpot.ok, "anonymous user was able to insert a spot");

    const anonReadSubmissions = await asUser(client, "anon", null, "select * from submissions");
    expect(!anonReadSubmissions.ok, "anonymous user was able to read submissions");

    const userInsertSpot = await asUser(
      client,
      "authenticated",
      user1Id,
      "insert into spots (slug, name_ml, district) values ('user-hack', 'hack', 'Kannur')",
    );
    expect(!userInsertSpot.ok, "non-admin authenticated user was able to insert a spot");

    const ownSubmission = await asUser(
      client,
      "authenticated",
      user1Id,
      `insert into submissions (kind, payload, submitted_by)
       values ('new_spot', '{"name_ml":"സ്വന്തം","district":"Kannur","type":"temple","schedules":[]}'::jsonb, $1)
       returning id`,
      [user1Id],
    );
    expect(ownSubmission.ok, `user could not insert their own submission: ${!ownSubmission.ok ? ownSubmission.message : ""}`);

    const spoofSubmission = await asUser(
      client,
      "authenticated",
      user1Id,
      `insert into submissions (kind, payload, submitted_by)
       values ('new_spot', '{}'::jsonb, $1)`,
      [user2Id],
    );
    expect(!spoofSubmission.ok, "user was able to submit as another user");

    const ownRead = await asUser(
      client,
      "authenticated",
      user1Id,
      "select * from submissions where submitted_by = $1",
      [user1Id],
    );
    expect(ownRead.ok && ownRead.rows.length === 1, "user could not read their own submission");

    const otherRead = await asUser(
      client,
      "authenticated",
      user2Id,
      "select * from submissions where submitted_by = $1",
      [user1Id],
    );
    expect(otherRead.ok && otherRead.rows.length === 0, "another user could read someone else's submission");

    const nonAdminApprove = await asUser(
      client,
      "authenticated",
      user1Id,
      "select approve_submission($1)",
      [ownSubmission.ok ? ownSubmission.rows[0]?.id : ""],
    );
    expect(!nonAdminApprove.ok, "non-admin was able to call approve_submission");

    const adminRead = await asUser(client, "authenticated", adminId, "select * from submissions");
    expect(adminRead.ok && adminRead.rows.length >= 1, "admin could not read submissions");

    const adminSubmission = await asUser(
      client,
      "authenticated",
      adminId,
      `insert into submissions (kind, payload, submitted_by)
       values ('new_spot', '{"name_ml":"അഡ്മിൻ സ്ഥലം","name_en":"Admin Place","district":"Kannur","type":"temple","town":"Kannur","schedules":[{"kind":"daily","start_time":"12:00","end_time":"14:30","meal":"lunch","time_is_approx":true}]}'::jsonb, $1)
       returning id`,
      [adminId],
    );
    expect(adminSubmission.ok, `admin could not create a submission: ${!adminSubmission.ok ? adminSubmission.message : ""}`);

    const approved = await asUser(
      client,
      "authenticated",
      adminId,
      "select approve_submission($1)",
      [adminSubmission.ok ? adminSubmission.rows[0]?.id : ""],
    );
    expect(approved.ok, `admin approval failed: ${!approved.ok ? approved.message : ""}`);

    const approvedSpot = await client.query("select * from spots where name_en = 'Admin Place'");
    expect(approvedSpot.rows.length === 1, "approved submission did not create a spot");
    expect(approvedSpot.rows[0]?.verification === "verified", "approved spot was not verified");

    const approvedRules = await client.query(
      "select kind, start_time from schedules where spot_id = $1",
      [approvedSpot.rows[0]?.id],
    );
    expect(approvedRules.rows.length === 1, "approved new place did not insert its rule");
    expect(approvedRules.rows[0]?.kind === "daily", "approved rule kind is wrong");

    // An edit submission must replace rules from the top-level `schedules`
    // field, not lose them when the payload is narrowed to `changes`.
    const editPayload = JSON.stringify({
      spot_id: approvedSpot.rows[0]?.id,
      changes: { phone: "0497 0000000" },
      schedules: [
        {
          kind: "weekly",
          days_of_week: [0],
          start_time: "19:00",
          end_time: "21:00",
          meal: "dinner",
          time_is_approx: true,
        },
      ],
    });
    const editSubmission = await asUser(
      client,
      "authenticated",
      adminId,
      `insert into submissions (kind, target_spot_id, payload, submitted_by)
       values ('edit_spot', $1, $2::jsonb, $3)
       returning id`,
      [approvedSpot.rows[0]?.id, editPayload, adminId],
    );
    expect(editSubmission.ok, `admin could not create an edit submission: ${!editSubmission.ok ? editSubmission.message : ""}`);
    const editApproved = await asUser(
      client,
      "authenticated",
      adminId,
      "select approve_submission($1)",
      [editSubmission.ok ? editSubmission.rows[0]?.id : ""],
    );
    expect(editApproved.ok, `edit approval failed: ${!editApproved.ok ? editApproved.message : ""}`);
    const editedSpot = await client.query("select phone from spots where id = $1", [
      approvedSpot.rows[0]?.id,
    ]);
    expect(editedSpot.rows[0]?.phone === "0497 0000000", "edit approval did not update the phone");
    const editedRules = await client.query(
      "select kind from schedules where spot_id = $1",
      [approvedSpot.rows[0]?.id],
    );
    expect(
      editedRules.rows.length === 1 && editedRules.rows[0]?.kind === "weekly",
      "edit approval dropped or kept the wrong replacement rules",
    );

    const nonAdminReject = await asUser(
      client,
      "authenticated",
      user1Id,
      "select reject_submission($1, 'no')",
      [ownSubmission.ok ? ownSubmission.rows[0]?.id : ""],
    );
    expect(!nonAdminReject.ok, "non-admin was able to call reject_submission");

    const anonHidden = await asUser(
      client,
      "anon",
      null,
      "select * from spots where is_active = false",
    );
    expect(anonHidden.ok && anonHidden.rows.length === 0, "anonymous user could read a hidden spot");

    console.log("  security checks passed");
    console.log("All database tests passed.");
  } finally {
    if (client) await client.end().catch(() => undefined);
    if (containerStarted) {
      try {
        docker(["rm", "-f", containerName]);
      } catch {
        // Container already gone.
      }
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
