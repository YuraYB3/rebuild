// Stops a build that would ship broken or secret Supabase values to the browser.
import nextEnv from "@next/env";
nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV === "development");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
const problems = [];

if (!url && !key) {
  console.log("Supabase is not configured. RE:BUILD will keep data on this device only, without sign-in or sync.");
} else {
  if (!url || !/^https?:\/\/[^/]+\/?$/.test(url)) problems.push("NEXT_PUBLIC_SUPABASE_URL should look like https://<project>.supabase.co");
  if (!key) problems.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing");
  else if (key.startsWith("sb_secret_")) problems.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY holds a SECRET key. It would be public. Use the publishable key, and rotate this one");
  else if (key.startsWith("eyJ")) {
    let role;
    try {
      role = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()).role;
    } catch {}
    if (role !== "anon") problems.push(`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY has the role "${role}". It would be public. Use the publishable or anon key`);
  } else if (!key.startsWith("sb_publishable_")) problems.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY should start with sb_publishable_");
}
for (const name of Object.keys(process.env))
  if (name.startsWith("NEXT_PUBLIC_") && /sb_secret_|postgres(ql)?:\/\//.test(process.env[name] ?? "")) problems.push(`${name} holds a secret, and NEXT_PUBLIC_ values are public`);

if (problems.length) {
  console.error(`Environment problems:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
if (url) console.log("Supabase values look right.");
