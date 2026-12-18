interface Feed {
  id: string;
  title: string;
  htmlUrl?: string;
  feeds?: Feed[];
}

interface UnreadFeed {
  id: string;
  count: number;
  newestItemTimestampUsec: string;
}

interface FullFeed extends Feed {
  unread: number;
  newestItemTimestampUsec: string;
}

interface FeedContentSummary {
  content: string;
}

interface FeedContentCanonical {
  href: string;
}

interface FeedContent {
  id: string;
  title: string;
  categories: string[];
  timestampUsec: string;
  canonical: FeedContentCanonical[];
  summary: FeedContentSummary;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isUnreadFeed(value: unknown): value is UnreadFeed {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.count === "number" &&
    typeof value.newestItemTimestampUsec === "string"
  );
}

function isFeedContent(value: unknown): value is FeedContent {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.timestampUsec === "string" &&
    Array.isArray(value.categories) &&
    value.categories.every((c) => typeof c === "string") &&
    Array.isArray(value.canonical) &&
    value.canonical.every((c) => isRecord(c) && typeof c.href === "string") &&
    isRecord(value.summary) &&
    typeof value.summary.content === "string"
  );
}

interface Category {
  id: string;
}

interface Subscription extends Feed {
  categories?: Category[];
}

interface Tag {
  id: string;
  type?: string;
}

function isCategory(value: unknown): value is Category {
  return isRecord(value) && typeof value.id === "string";
}

function isSubscription(value: unknown): value is Subscription {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    (value.htmlUrl === undefined || typeof value.htmlUrl === "string") &&
    (value.categories === undefined ||
      (Array.isArray(value.categories) && value.categories.every(isCategory)))
  );
}

function isTag(value: unknown): value is Tag {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    (value.type === undefined || typeof value.type === "string")
  );
}

interface Params {
  output?: string;
  n?: string | number;
  c?: string;
}

interface RequestData {
  T?: string;
  i?: string[];
  a?: string;
  r?: string;
  s?: string;
}

const FETCH_TIMEOUT = 5000;

let base: string | null = null;
let session: string | null = null;
let token: string | null = null;

function getBase(): string | null {
  return base;
}

function setBase(value: string | null): void {
  base = value;
}

function getSession(): string | null {
  return session;
}

function setSession(value: string | null): void {
  session = value;
}

async function isLoggedIn(): Promise<boolean> {
  if (base === null || session === null) {
    return false;
  }
  try {
    const data = await requestJson("reader/api/0/user-info");
    return "userId" in data;
  } catch {
    return false;
  }
}

async function login(user: string, pass: string): Promise<boolean> {
  if (!base) {
    throw new Error("Set base before login");
  }
  session = null;
  const url = new URL("accounts/ClientLogin", base);
  url.searchParams.append("Email", user);
  url.searchParams.append("Passwd", pass);
  try {
    const response = await fetch(url, {
      method: "POST",
      signal: AbortSignal.timeout(FETCH_TIMEOUT)
    });
    const rows = (await response.text()).split("\n").map((r) => r.split("="));
    for (const row of rows) {
      if (row[0] === "Auth") {
        session = row[1];
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

async function logout(): Promise<boolean> {
  session = null;
  token = null;
  localStorage.removeItem("FRSession");
  localStorage.removeItem("FRHost");
  return true;
}

async function getFeeds(): Promise<Feed[]> {
  const [subData, tagData] = await Promise.all([
    requestJson("reader/api/0/subscription/list"),
    requestJson("reader/api/0/tag/list")
  ]);
  const subs: unknown = subData["subscriptions"];
  const tags: unknown = tagData["tags"];
  if (!Array.isArray(subs) || !subs.every(isSubscription)) {
    throw new Error("Unexpected subscriptions response");
  }
  if (!Array.isArray(tags) || !tags.every(isTag)) {
    throw new Error("Unexpected tags response");
  }
  const folders: Feed[] = tags
    .filter((tag) => tag.type !== undefined)
    .map((tag) => ({
      id: tag.id,
      title: tag.id.split("/").pop() ?? tag.id,
      feeds: subs.filter((feed) => feed.categories?.some((cat) => cat.id === tag.id))
    }));
  return [...subs, ...folders];
}

async function getContent(id: string, limit: string | number, c: string): Promise<FeedContent[]> {
  const resp = await requestJson("reader/api/0/stream/contents/" + id, { n: limit, c });
  const items: unknown = resp["items"];
  if (!Array.isArray(items) || !items.every(isFeedContent)) {
    throw new Error("Unexpected feed content response");
  }
  return items;
}

function markReadItems(ids: string[]): Promise<boolean> {
  return postOk("reader/api/0/edit-tag", { i: ids, a: "user/-/state/com.google/read" });
}

function markUnreadItems(ids: string[]): Promise<boolean> {
  return postOk("reader/api/0/edit-tag", { i: ids, r: "user/-/state/com.google/read" });
}

function markReadFeed(id: string): Promise<boolean> {
  return postOk("reader/api/0/mark-all-as-read", { s: id });
}

async function getUnreads(): Promise<UnreadFeed[]> {
  const resp = await requestJson("reader/api/0/unread-count");
  const counts: unknown = resp["unreadcounts"];
  if (!Array.isArray(counts) || !counts.every(isUnreadFeed)) {
    throw new Error("Unexpected unread counts response");
  }
  return counts;
}

async function getFeedsFull(): Promise<FullFeed[]> {
  const [feedList, unreadList] = await Promise.all([getFeeds(), getUnreads()]);
  const unreadMap = new Map(unreadList.map((u) => [u.id, u]));
  return feedList.flatMap((feed): FullFeed[] => {
    const unread = unreadMap.get(feed.id);
    if (!unread) {
      console.error("Unread not found for ", feed.id);
      return [];
    }
    return [
      {
        ...feed,
        unread: unread.count,
        newestItemTimestampUsec: unread.newestItemTimestampUsec
      }
    ];
  });
}

async function postOk(path: string, data: RequestData): Promise<boolean> {
  try {
    return (await request(path, { output: "text" }, data, true)) === "OK";
  } catch {
    return false;
  }
}

async function getToken(): Promise<string> {
  if (token) {
    return token;
  }
  const resp = await request("reader/api/0/token", { output: "text" });
  if (typeof resp !== "string" || !resp) {
    throw new Error("Response without token");
  }
  token = resp;
  return resp;
}

async function requestJson(path: string, params?: Params): Promise<Record<string, unknown>> {
  const data = await request(path, params);
  if (!isRecord(data)) {
    throw new Error("Unexpected response from " + path);
  }
  return data;
}

async function request(
  path: string | URL,
  params?: Params,
  data?: RequestData,
  withToken?: boolean
): Promise<unknown> {
  const idata = data || {};
  if (withToken) {
    idata["T"] = await getToken();
  }
  const headers = new Headers();
  if (session) {
    headers.append("Authorization", "GoogleLogin auth=" + session);
  }
  if (!base) {
    throw new Error("Set base before requests");
  }
  const url = new URL(path, base);
  const iparams = params || {};
  if (!("output" in iparams)) {
    iparams["output"] = "json";
  }
  for (const [key, value] of Object.entries(iparams)) {
    if (Array.isArray(value)) {
      for (const v of value) {
        url.searchParams.append(key, String(v));
      }
    } else {
      url.searchParams.append(key, String(value));
    }
  }
  const formData = new URLSearchParams();
  for (const [key, value] of Object.entries(idata)) {
    if (Array.isArray(value)) {
      for (const v of value) {
        if (typeof v === "string") {
          formData.append(key, v);
        }
      }
    } else {
      if (typeof value === "string") {
        formData.append(key, value);
      }
    }
  }

  const response = await fetch(url, {
    method: "POST",
    body: formData,
    headers: headers,
    signal: AbortSignal.timeout(FETCH_TIMEOUT)
  });
  return iparams["output"] === "json" ? response.json() : response.text();
}

export {
  getBase,
  setBase,
  getSession,
  setSession,
  isLoggedIn,
  login,
  logout,
  getFeeds,
  getFeedsFull,
  getContent,
  getUnreads,
  markReadFeed,
  markReadItems,
  markUnreadItems,
  type Feed,
  type UnreadFeed,
  type FullFeed,
  type FeedContent
};
