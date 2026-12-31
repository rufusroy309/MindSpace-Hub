/**
 * Personal Knowledge Hub — 1,000-item Search Speed Benchmark (R8)
 *
 * Uses ONLY NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY from .env.local
 * and authenticates with the owner's email/password (via OWNER_EMAIL / OWNER_PASSWORD
 * env vars or interactive prompt). No service-role key is required.
 *
 * Automatically cleans up ONLY the sample rows tagged with __perf_test_1000__
 * (and temporary tag __perf_tag_1000__) inside a finally block.
 *
 * Usage:
 *   node scripts/benchmark-search.mjs
 *   # or with temporary env vars:
 *   $env:OWNER_EMAIL="you@example.com"; $env:OWNER_PASSWORD="..."; node scripts/benchmark-search.mjs
 */

import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { createClient } from "@supabase/supabase-js";

const SAMPLE_COUNT = 1000;
const BATCH_SIZE = 200;
const MARKER = "__perf_test_1000__";
const TAG_MARKER = "__perf_tag_1000__";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return {};
  const content = fs.readFileSync(envPath, "utf8");
  const vars = {};
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, "");
    vars[key] = val;
  }
  return vars;
}

function prompt(question, hidden = false) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    if (hidden) {
      const origWrite = rl._writeToOutput;
      rl._writeToOutput = function (char) {
        if (char === "\n" || char === "\r\n" || char === "\r") {
          origWrite.call(rl, char);
        } else {
          origWrite.call(rl, "*");
        }
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function run() {
  const fileEnv = loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || fileEnv.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || fileEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.");
    process.exit(1);
  }

  const email = process.env.OWNER_EMAIL || (await prompt("Owner email: "));
  const password = process.env.OWNER_PASSWORD || (await prompt("Owner password: ", true));

  const supabase = createClient(url, anonKey);
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (authError || !authData.user) {
    console.error("Sign-in failed:", authError?.message || "Unknown error");
    process.exit(1);
  }

  const ownerId = authData.user.id;
  console.log(`Signed in as ${authData.user.email}`);

  const { data: topics } = await supabase
    .from("topics")
    .select("id, name, parent_id")
    .is("deleted_at", null);

  const topicList = topics ?? [];
  const sampleTopic = topicList[0] ?? null;
  const types = ["youtube", "instagram", "pdf_drive", "article", "note"];

  let tempTagId = null;

  try {
    // 1. Create temporary benchmark tag
    const { data: tagRow, error: tagError } = await supabase
      .from("tags")
      .insert({ owner_id: ownerId, name: TAG_MARKER })
      .select("id")
      .single();

    if (tagError || !tagRow) {
      throw new Error(`Failed to create temp tag: ${tagError?.message}`);
    }
    tempTagId = tagRow.id;

    // 2. Insert 1,000 sample items in batches
    console.log(`Inserting ${SAMPLE_COUNT} sample items (${MARKER})...`);
    const insertedIds = [];
    for (let offset = 0; offset < SAMPLE_COUNT; offset += BATCH_SIZE) {
      const batch = [];
      for (let i = offset; i < Math.min(offset + BATCH_SIZE, SAMPLE_COUNT); i += 1) {
        const assignedTopic =
          topicList.length > 0 && i % 10 !== 0
            ? topicList[i % topicList.length].id
            : null;
        const type = types[i % types.length];
        batch.push({
          owner_id: ownerId,
          topic_id: assignedTopic,
          type,
          title:
            i === 777
              ? `${MARKER} Needle Transformer Architecture Guide`
              : `${MARKER} Sample Resource #${i}`,
          url: type === "note" ? null : `https://example.com/${MARKER}/${i}`,
          note:
            i === 555
              ? `${MARKER} Unique note token: quantumbanana42`
              : `${MARKER} Generated benchmark item ${i} for search speed testing.`,
        });
      }

      const { data: inserted, error: insertError } = await supabase
        .from("resources")
        .insert(batch)
        .select("id");

      if (insertError) {
        throw new Error(`Batch insert failed at ${offset}: ${insertError.message}`);
      }
      insertedIds.push(...(inserted ?? []).map((r) => r.id));
    }

    // Tag item #42 (and 20 others) with TAG_MARKER
    const taggedRows = insertedIds.slice(0, 20).map((resourceId) => ({
      resource_id: resourceId,
      tag_id: tempTagId,
    }));
    const { error: linkError } = await supabase.from("resource_tags").insert(taggedRows);
    if (linkError) {
      throw new Error(`Failed to link sample tags: ${linkError.message}`);
    }

    console.log(`Inserted ${insertedIds.length} sample items. Running timed searches...\n`);

    const cases = [
      {
        label: "Title search",
        params: { search_query: "Needle Transformer", filter_type: null, filter_topic: null, filter_tag_id: null },
      },
      {
        label: "Note search",
        params: { search_query: "quantumbanana42", filter_type: null, filter_topic: null, filter_tag_id: null },
      },
      {
        label: "Tag search",
        params: { search_query: TAG_MARKER, filter_type: null, filter_topic: null, filter_tag_id: null },
      },
      {
        label: "Topic name search",
        params: {
          search_query: sampleTopic ? sampleTopic.name : MARKER,
          filter_type: null,
          filter_topic: null,
          filter_tag_id: null,
        },
      },
      {
        label: "Combined (query + type + tag)",
        params: {
          search_query: MARKER,
          filter_type: "youtube",
          filter_topic: null,
          filter_tag_id: tempTagId,
        },
      },
    ];

    let allFast = true;
    for (const c of cases) {
      const start = performance.now();
      const { data, error } = await supabase.rpc("search_resources", c.params);
      const elapsed = Math.round(performance.now() - start);
      if (error) {
        console.error(`  FAIL  ${c.label}: ${error.message}`);
        allFast = false;
      } else {
        const pass = elapsed < 1000;
        if (!pass) allFast = false;
        console.log(
          `  ${pass ? "PASS" : "SLOW"}  ${c.label.padEnd(32)} ${String(elapsed).padStart(4)} ms  (${data?.length ?? 0} rows)`
        );
      }
    }

    console.log(
      allFast
        ? "\nResult: All searches finished under 1,000 ms (R8 PASS)."
        : "\nResult: One or more searches failed or exceeded 1,000 ms."
    );
  } finally {
    // 3. Remove ONLY sample items and temporary benchmark tag
    console.log("\nCleaning up ONLY sample benchmark items...");
    const { error: cleanupResError, count: deletedResCount } = await supabase
      .from("resources")
      .delete({ count: "exact" })
      .like("title", `${MARKER}%`);

    if (cleanupResError) {
      console.error("Cleanup resources error:", cleanupResError.message);
    } else {
      console.log(`Removed ${deletedResCount ?? 0} sample resources.`);
    }

    if (tempTagId) {
      const { error: cleanupTagError } = await supabase
        .from("tags")
        .delete()
        .eq("id", tempTagId)
        .eq("name", TAG_MARKER);
      if (cleanupTagError) {
        console.error("Cleanup tag error:", cleanupTagError.message);
      } else {
        console.log(`Removed temporary tag ${TAG_MARKER}.`);
      }
    }

    await supabase.auth.signOut();
  }
}

run().catch((err) => {
  console.error("Benchmark failed:", err);
  process.exit(1);
});
