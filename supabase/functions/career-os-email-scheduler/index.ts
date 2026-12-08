import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
};

type Snapshot = {
  tasks?: Array<{ title?: string; date?: string; done?: boolean; priority?: string }>;
  sessions?: Array<{ title?: string; date?: string; duration?: number; category?: string }>;
  goal?: number;
  settings?: {
    timezone?: string;
    dailyReminder?: boolean;
    reminderTime?: string;
    weeklyReport?: boolean;
    reportDay?: string | number;
    reportTime?: string;
  };
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!
  );
}

function localClock(timezone: string, now: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  const weekday = ({ Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 } as Record<string, number>)[p.weekday] ?? -1;
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    weekday,
    minuteOfDay: Number(p.hour) * 60 + Number(p.minute),
  };
}

function dueAtOrAfterTime(nowMinute: number, target?: string) {
  if (!target || !/^([01]\d|2[0-3]):[0-5]\d$/.test(target)) return false;
  const [h, m] = target.split(":").map(Number);
  // Catch up later on the same local date if the scheduler was unavailable at the exact time.
  // The per-user/type/date delivery log below guarantees no duplicate daily send.
  return nowMinute >= (h * 60 + m);
}

function weekStart(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dow = (dt.getUTCDay() + 6) % 7;
  dt.setUTCDate(dt.getUTCDate() - dow);
  return dt.toISOString().slice(0, 10);
}

async function sendEmail(to: string, subject: string, text: string, html: string) {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("CAREER_OS_EMAIL_FROM");
  if (!apiKey || !from) throw new Error("Missing RESEND_API_KEY or CAREER_OS_EMAIL_FROM Edge Function secret.");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject, text, html }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`Resend rejected the email (HTTP ${response.status}): ${payload.message ?? JSON.stringify(payload)}`);
  }
  return String(payload.id ?? "");
}

async function deliverOnce(
  admin: ReturnType<typeof createClient>,
  userId: string,
  recipient: string,
  type: "daily" | "weekly",
  localDate: string,
  subject: string,
  textBody: string,
  htmlBody: string,
) {
  // One row per user/type/local date. Existing failed rows are eligible for retry.
  let deliveryId: string | null = null;
  const { data: inserted, error: insertError } = await admin
    .from("career_os_email_log")
    .insert({
      user_id: userId,
      reminder_type: type,
      local_date: localDate,
      recipient,
      status: "processing",
    })
    .select("id")
    .maybeSingle();

  if (insertError?.code === "23505") {
    const { data: existing, error: lookupError } = await admin
      .from("career_os_email_log")
      .select("id,status,created_at")
      .eq("user_id", userId)
      .eq("reminder_type", type)
      .eq("local_date", localDate)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (!existing?.id) return "not_claimed";
    if (existing.status === "sent" || existing.status === "processing") return "already_sent_or_claimed";

    // Retry a previously failed delivery by atomically reclaiming its failed row.
    const { data: reclaimed, error: reclaimError } = await admin
      .from("career_os_email_log")
      .update({ status: "processing", recipient, last_error: null })
      .eq("id", existing.id)
      .eq("status", "failed")
      .select("id")
      .maybeSingle();
    if (reclaimError) throw reclaimError;
    if (!reclaimed?.id) return "already_sent_or_claimed";
    deliveryId = reclaimed.id;
  } else {
    if (insertError) throw insertError;
    if (!inserted?.id) return "not_claimed";
    deliveryId = inserted.id;
  }

  try {
    const providerId = await sendEmail(recipient, subject, textBody, htmlBody);
    const { error } = await admin.from("career_os_email_log").update({
      status: "sent",
      provider_message_id: providerId || null,
      sent_at: new Date().toISOString(),
      last_error: null,
    }).eq("id", deliveryId);
    if (error) throw error;
    return "sent";
  } catch (error) {
    await admin.from("career_os_email_log").update({
      status: "failed",
      last_error: String(error).slice(0, 1000),
    }).eq("id", deliveryId);
    throw error;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const secretKeyEnv = Deno.env.get("SUPABASE_SECRET_KEYS");
  let secretKeys: Record<string, string> = {};
  if (secretKeyEnv) {
    try {
      secretKeys = JSON.parse(secretKeyEnv);
    } catch {
      return json({ error: "Supabase secret-key environment variable is malformed." }, 500);
    }
  }

  // Use a dedicated named secret key for scheduler requests and admin DB access.
  // Create this key in Settings -> API Keys with the name "career_os_scheduler".
  const schedulerKey = secretKeys.career_os_scheduler ?? "";
  const suppliedKey = req.headers.get("apikey") ?? "";
  if (!supabaseUrl || !schedulerKey || !suppliedKey || suppliedKey !== schedulerKey) {
    return json({ error: "Unauthorized scheduler request: missing or invalid career_os_scheduler API key." }, 401);
  }

  const resendKey = Deno.env.get("RESEND_API_KEY");
  const sender = Deno.env.get("CAREER_OS_EMAIL_FROM");
  if (!resendKey || !sender) return json({ error: "Email provider secrets are not configured." }, 500);

  const admin = createClient(supabaseUrl, schedulerKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const now = new Date();
  let page = 1;
  const perPage = 500;
  let inspected = 0;
  let sent = 0;
  let skipped = 0;
  const errors: string[] = [];

  while (true) {
    const { data: userPage, error: usersError } = await admin.auth.admin.listUsers({ page, perPage });
    if (usersError) return json({ error: "Could not list users: " + usersError.message }, 500);
    const users = userPage.users;
    if (!users.length) break;

    for (const user of users) {
      if (!user.email || !user.email_confirmed_at) continue;
      inspected++;
      const { data: row, error: rowError } = await admin
        .from("career_os_data")
        .select("data")
        .eq("user_id", user.id)
        .maybeSingle();
      if (rowError) {
        errors.push(`${user.id}: snapshot lookup failed: ${rowError.message}`);
        continue;
      }
      const snapshot = (row?.data ?? {}) as Snapshot;
      const settings = snapshot.settings ?? {};
      const timezone = settings.timezone || "Asia/Kolkata";
      let clock: ReturnType<typeof localClock>;
      try {
        clock = localClock(timezone, now);
      } catch {
        errors.push(`${user.id}: invalid timezone ${timezone}`);
        continue;
      }

      const tasks = snapshot.tasks ?? [];
      const sessions = snapshot.sessions ?? [];
      const todayTasks = tasks.filter((t) => t.date === clock.date);
      const completed = todayTasks.filter((t) => t.done).length;
      const pending = todayTasks.filter((t) => !t.done);
      const goal = Number(snapshot.goal ?? 90);
      const todayMinutes = sessions.filter((s) => s.date === clock.date).reduce((sum, s) => sum + Number(s.duration ?? 0), 0);

      if (settings.dailyReminder === true && dueAtOrAfterTime(clock.minuteOfDay, settings.reminderTime || "20:30")) {
        const subject = "Your Career OS daily check-in";
        const textBody = [
          "Your daily Career OS check-in",
          "",
          `Learning today: ${todayMinutes} / ${goal} minutes`,
          `Tasks completed: ${completed} / ${todayTasks.length}`,
          "",
          pending.length ? "Still open today:" : "No pending tasks scheduled for today.",
          ...pending.slice(0, 8).map((t) => `- ${t.title ?? "Untitled task"}`),
          "",
          "Open Career OS: https://sudevnprabhu-snp.github.io/career-os/",
        ].join("\n");
        const htmlBody = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#182234"><h2>Your daily check-in</h2><p>Learning today: <b>${todayMinutes} / ${goal} minutes</b></p><p>Tasks completed: <b>${completed} / ${todayTasks.length}</b></p><h3>Pending tasks</h3>${pending.length ? "<ul>" + pending.slice(0, 8).map((t) => `<li>${escapeHtml(t.title ?? "Untitled task")}</li>`).join("") + "</ul>" : "<p>No pending tasks scheduled for today.</p>"}<p><a href="https://sudevnprabhu-snp.github.io/career-os/">Open Career OS</a></p></div>`;
        try {
          const result = await deliverOnce(admin, user.id, user.email, "daily", clock.date, subject, textBody, htmlBody);
          if (result === "sent") sent++; else skipped++;
        } catch (error) { errors.push(`${user.id} daily: ${String(error)}`); }
      }

      const weeklyDay = Number(settings.reportDay ?? 1);
      if (settings.weeklyReport === true && clock.weekday === weeklyDay && dueAtOrAfterTime(clock.minuteOfDay, settings.reportTime || "18:00")) {
        const start = weekStart(clock.date);
        const weekSessions = sessions.filter((s) => typeof s.date === "string" && s.date >= start && s.date <= clock.date);
        const weekMinutes = weekSessions.reduce((sum, s) => sum + Number(s.duration ?? 0), 0);
        const weekTasks = tasks.filter((t) => typeof t.date === "string" && t.date >= start && t.date <= clock.date);
        const weekDone = weekTasks.filter((t) => t.done).length;
        const subject = "Your Career OS weekly review";
        const textBody = [
          "Your Career OS weekly review",
          "",
          `Learning time: ${Math.floor(weekMinutes / 60)}h ${weekMinutes % 60}m`,
          `Sessions logged: ${weekSessions.length}`,
          `Tasks completed: ${weekDone} / ${weekTasks.length}`,
          "",
          "Learning sessions:",
          ...weekSessions.slice(-10).map((s) => `- ${s.date}: ${s.title ?? s.category ?? "Learning"} (${s.duration ?? 0} min)`),
          "",
          "Review: What concrete output did you produce? What blocked progress? What is the next important deliverable?",
          "",
          "Open Career OS: https://sudevnprabhu-snp.github.io/career-os/",
        ].join("\n");
        const htmlBody = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#182234"><h2>Your weekly review</h2><p>Learning time: <b>${Math.floor(weekMinutes / 60)}h ${weekMinutes % 60}m</b></p><p>Sessions logged: <b>${weekSessions.length}</b></p><p>Tasks completed: <b>${weekDone} / ${weekTasks.length}</b></p><h3>Recent sessions</h3>${weekSessions.length ? "<ul>" + weekSessions.slice(-10).map((s) => `<li>${escapeHtml(s.date)} — ${escapeHtml(s.title ?? s.category ?? "Learning")} (${Number(s.duration ?? 0)} min)</li>`).join("") + "</ul>" : "<p>No sessions logged this week.</p>"}<p>Review: What did you produce? What blocked progress? What is next?</p><p><a href="https://sudevnprabhu-snp.github.io/career-os/">Open Career OS</a></p></div>`;
        try {
          const result = await deliverOnce(admin, user.id, user.email, "weekly", clock.date, subject, textBody, htmlBody);
          if (result === "sent") sent++; else skipped++;
        } catch (error) { errors.push(`${user.id} weekly: ${String(error)}`); }
      }
    }
    if (users.length < perPage) break;
    page++;
  }

  return json({ ok: errors.length === 0, inspected, sent, skipped, errors });
});
