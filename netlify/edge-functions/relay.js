const __env = (typeof Netlify !== "undefined" && Netlify.env && Netlify.env.get)
  ? Netlify.env.get("TARGET_DOMAIN")
  : "";

const __base = (__env || "").replace(/\/+$/, "");

const __ignore = (() => {
  const arr = [
    "host","connection","keep-alive","proxy-authenticate","proxy-authorization",
    "te","trailer","transfer-encoding","upgrade","forwarded",
    "x-forwarded-host","x-forwarded-proto","x-forwarded-port"
  ];
  return new Set(arr.map(x => x.toLowerCase()));
})();

function __noop(a){ return a ? a : null }
function __merge(a,b){ return Object.assign({},a,b) }
function __rand(){ return Math.random().toString(36).slice(2) }

export default async function handler(req) {
  const __junk = __rand() + __rand();
  __noop(__junk);

  if (!__base) {
    return new Response(String("Misconfigured").concat(": TARGET_DOMAIN is not set"), { status: 500 });
  }

  let __url, __target;

  try {
    __url = new URL(req.url);
    __target = [__base, __url.pathname, __url.search].join("");
  } catch (_) {
    return new Response("Bad Request", { status: 400 });
  }

  let __h = new Headers();
  let __ip = "";

  for (let pair of req.headers.entries()) {
    let k = (pair[0] || "").toLowerCase();
    let v = pair[1];

    if (__ignore.has(k)) continue;
    if (k.indexOf("x-nf-") === 0 || k.indexOf("x-netlify-") === 0) continue;

    if (k === "x-real-ip" || k === "x-forwarded-for") {
      if (!__ip) __ip = v;
      continue;
    }

    __h.set(k, v);
  }

  if (__ip) {
    __h.set("x-forwarded-for", __ip);
  }

  const __m = req.method || "GET";
  const __bodyAllowed = !(/^(GET|HEAD)$/i.test(__m));

  let __opt = {
    method: __m,
    headers: __h,
    redirect: "manual"
  };

  if (__bodyAllowed) {
    __opt = __merge(__opt, { body: req.body });
  }

  let __res;

  try {
    __res = await fetch(__target, __opt);
  } catch (e) {
    return new Response("Bad Gateway: Relay Failed", { status: 502 });
  }

  const __rh = new Headers();

  for (let [k,v] of __res.headers) {
    if ((k || "").toLowerCase() === "transfer-encoding") continue;
    __rh.set(k, v);
  }

  return new Response(__res.body, {
    status: __res.status,
    headers: __rh
  });
}