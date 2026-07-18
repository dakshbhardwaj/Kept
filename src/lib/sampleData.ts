import type { Meeting } from "./types";

// Sample meetings are generated relative to "today" so the deliberate
// broken-promise / contradiction / open-item scenarios below always land
// correctly no matter when this is cloned, deployed, or demoed.

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

function daysFromToday(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function pretty(d: Date): string {
  return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

export function buildSampleMeetings(): Meeting[] {
  const m1 = daysAgo(24);
  const m2 = daysAgo(17);
  const m3 = daysAgo(10);
  const m4 = daysAgo(3);

  const billingDeadline = pretty(daysAgo(20)); // 4 days after m1 — well in the past by now
  const docsDeadline = pretty(daysAgo(12)); // shortly after m2, before m3
  const pricingDeadline = pretty(daysFromToday(2)); // genuinely still upcoming
  const roadmapDeadline = pretty(daysFromToday(9));

  return [
    {
      id: "seed_m1",
      date: iso(m1),
      title: `Weekly Sync — ${pretty(m1)}`,
      transcript: `Priya: Quick update — I'll ship the billing migration to Stripe by ${billingDeadline}, that's the plan for this week.
Sam: Great. Also, team, we've decided to go with Stripe over building our own billing layer in-house. That's final.
Dev: On my end, the auth service refactor is going smoothly, should be done in a couple weeks.
Marcus: I'll get the onboarding docs written up, targeting ${docsDeadline}.
Priya: Sounds good. Let's reconvene next week.`,
    },
    {
      id: "seed_m2",
      date: iso(m2),
      title: `Weekly Sync — ${pretty(m2)}`,
      transcript: `Sam: Let's go around. Dev, how's the auth refactor?
Dev: Actually stuck — we're blocked on the vendor's API keys for their identity provider, support hasn't gotten back to us. Can't move forward until that's unblocked.
Marcus: Docs are almost there, should have them out by ${docsDeadline} like I said.
Sam: Understood. Separately, marketing is asking for the new pricing page to be live in a couple weeks.
Priya: Noted, I'll loop in on that once I'm free.
Sam: Anything else? Ok, same time next week.`,
    },
    {
      id: "seed_m3",
      date: iso(m3),
      title: `Weekly Sync — ${pretty(m3)}`,
      transcript: `Dev: Good news — the auth refactor is actually done, we finished it last week and it's already deployed to prod.
Marcus: Onboarding docs are live, published those last week too.
Sam: Nice. On the pricing page — marketing wants it live by ${pricingDeadline}, so we've got some runway but let's not let it slip.
Priya: Sorry, been heads down on other fires, haven't gotten back to the billing migration yet. Hoping to circle back soon.
Sam: Ok, let's keep moving.`,
    },
    {
      id: "seed_m4",
      date: iso(m4),
      title: `Weekly Sync — ${pretty(m4)}`,
      transcript: `Sam: Pricing page is still tracking for ${pricingDeadline}, right?
Dev: Yep, on track from the eng side.
Marcus: I'll put together a first draft of the Q3 roadmap by ${roadmapDeadline}.
Sam: Perfect. Anything blocking anyone? ... Alright, that's it for today.`,
    },
  ];
}
