const ENDPOINT = "https://schedulebuilder.yorku.ca/vsb/getclassdata.jsp";

// VSB rejects requests when t and e don't match its own formula.
export function timeParams(now = Date.now()) {
  const t = Math.floor(now / 60000) % 1000;
  return { t, e: (t % 3) + (t % 19) + (t % 42) };
}

export function buildUrl({ term, course }, now) {
  const { t, e } = timeParams(now);
  return `${ENDPOINT}?${new URLSearchParams({ term, course_0_0: course, nouser: 1, t, e })}`;
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function attrs(tag) {
  const out = {};
  for (const [, name, value] of tag.matchAll(/([\w-]+)="([^"]*)"/g)) {
    out[name] = value.replace(/&(amp|lt|gt|quot|apos);/g, (_, n) => ENTITIES[n]);
  }
  return out;
}

// -1 means VSB has no count, so it is unknown and not zero.
function seatCount(os) {
  return /^\d+$/.test(os ?? "") ? Number(os) : null;
}

// You need a seat in every part of an option (lecture and lab).
function optionStatus(blocks) {
  if (blocks.some((b) => b.seats === 0)) return "full";
  if (blocks.some((b) => b.seats === null)) return "unknown";
  return "open";
}

// Service workers have no DOMParser, so read the tags with regex.
export function parseOptions(xml, { course, ssid }) {
  const courses = xml.match(/<course\s[\s\S]*?<\/course>/g) ?? [];
  const match = courses.find((c) => attrs(c.slice(0, c.indexOf("\n"))).key === course);
  if (!match) return [];

  const options = [];
  for (const [, head, body] of match.matchAll(/<selection\s([^>]*)>([\s\S]*?)<\/selection>/g)) {
    const selection = attrs(head);
    if (selection.ssid !== ssid) continue;
    const blocks = [...body.matchAll(/<block\s((?:"[^"]*"|[^">])*)>/g)].map(([, tag]) => {
      const b = attrs(tag);
      return { key: b.key, name: b.disp, section: b.usn, seats: seatCount(b.os) };
    });
    if (blocks.length) options.push({ key: selection.key, blocks, status: optionStatus(blocks) });
  }
  return options;
}

// status: open, full, unknown, signed-out or error
export async function checkSeats(watch, fetchFn = fetch) {
  let xml;
  try {
    const res = await fetchFn(buildUrl(watch), {
      credentials: "include", // Chrome adds the cookies, we never see them
      redirect: "manual", // a redirect means the York login page
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    if (res.type === "opaqueredirect") return { status: "signed-out" };
    if (!res.ok) return { status: "error", message: `VSB returned HTTP ${res.status}.` };
    xml = await res.text();
  } catch {
    return { status: "error", message: "Could not reach VSB." };
  }

  if (!xml.includes("<addcourse")) {
    return /<html|<!doctype html/i.test(xml)
      ? { status: "signed-out" }
      : { status: "error", message: "VSB sent a response this version can't read." };
  }

  const errors = (xml.match(/<errors>([\s\S]*?)<\/errors>/)?.[1] ?? "")
    .replace(/<[^>]*>/g, " ")
    .trim();
  if (errors) return { status: "error", message: `VSB said: ${errors}` };

  const options = parseOptions(xml, watch);
  if (!options.length) {
    return { status: "error", message: "VSB returned no sections for this course and term." };
  }
  const status = ["open", "unknown", "full"].find((s) => options.some((o) => o.status === s));
  return { status, options };
}
