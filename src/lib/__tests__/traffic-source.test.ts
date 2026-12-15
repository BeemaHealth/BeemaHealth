import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  detectInAppBrowser,
  inferTrafficSource,
  referrerHost,
} from "@/lib/traffic-source";
import {
  capturePageUtms,
  clearPendingUtms,
  clearTrafficDiagnostics,
  getInferredTrafficDiagnostics,
  getTrafficDiagnostics,
} from "@/lib/utm";

const IG_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 350.0.0";
const FB_UA =
  "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/450.0.0]";
const TT_UA =
  "Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148 musical_ly_36.0.0 BytedanceWebview/d8a21c6";
const SAFARI_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1";

const base = { search: "", referrer: "", userAgent: SAFARI_UA };

const clearAll = () => {
  clearPendingUtms();
  clearTrafficDiagnostics();
};

describe("detectInAppBrowser", () => {
  it("recognises in-app browsers and leaves normal Safari alone", () => {
    expect(detectInAppBrowser(IG_UA)).toBe("instagram");
    expect(detectInAppBrowser(FB_UA)).toBe("facebook");
    expect(detectInAppBrowser(TT_UA)).toBe("tiktok");
    expect(detectInAppBrowser(SAFARI_UA)).toBe("none");
    expect(detectInAppBrowser("")).toBe("none");
  });
});

describe("referrerHost", () => {
  it("returns host only, and none for empty, own-site or garbage", () => {
    expect(referrerHost("https://l.facebook.com/l.php?u=x")).toBe(
      "l.facebook.com",
    );
    expect(referrerHost("")).toBe("none");
    expect(referrerHost("not a url")).toBe("none");
    expect(referrerHost("https://www.example.com/a", "example.com")).toBe(
      "none",
    );
  });
});

describe("inferTrafficSource", () => {
  it("never overrides a real utm_source", () => {
    const r = inferTrafficSource({
      ...base,
      search: "?utm_source=newsletter&fbclid=abc",
      userAgent: IG_UA,
    });
    expect(r.utms).toBeNull();
    expect(r.diagnostics.inferred_by).toBe("utm");
  });

  it("does not touch visits that have a referrer (GA4 handles them)", () => {
    const r = inferTrafficSource({
      ...base,
      referrer: "https://www.google.com/",
      userAgent: IG_UA,
    });
    expect(r.utms).toBeNull();
    expect(r.diagnostics).toMatchObject({
      inferred_by: "has_referrer",
      referrer_host: "www.google.com",
    });
  });

  it("fbclid in the Instagram app is paid Instagram", () => {
    const r = inferTrafficSource({
      ...base,
      search: "?fbclid=IwAR1",
      userAgent: IG_UA,
    });
    expect(r.utms).toEqual({
      utm_source: "instagram",
      utm_medium: "paid_social",
    });
    expect(r.diagnostics.inferred_by).toBe("click_id");
  });

  it("fbclid in a normal browser defaults to facebook paid_social", () => {
    expect(inferTrafficSource({ ...base, search: "?fbclid=x" }).utms).toEqual({
      utm_source: "facebook",
      utm_medium: "paid_social",
    });
  });

  it("gclid maps to google cpc", () => {
    expect(inferTrafficSource({ ...base, search: "?gclid=x" }).utms).toEqual({
      utm_source: "google",
      utm_medium: "cpc",
    });
  });

  it("in-app browser with no click id is organic social", () => {
    const r = inferTrafficSource({ ...base, userAgent: TT_UA });
    expect(r.utms).toEqual({ utm_source: "tiktok", utm_medium: "social" });
    expect(r.diagnostics.inferred_by).toBe("in_app");
  });

  it("no signal at all stays true direct", () => {
    const r = inferTrafficSource(base);
    expect(r.utms).toBeNull();
    expect(r.diagnostics).toEqual({
      inferred_by: "none",
      in_app_browser: "none",
      referrer_host: "none",
    });
  });

  it("hostile query values are never echoed into the inferred utms", () => {
    const r = inferTrafficSource({
      ...base,
      search: "?fbclid=%3Cscript%3Ealert(1)%3C/script%3E",
      userAgent: IG_UA,
    });
    expect(JSON.stringify(r.utms)).not.toContain("script");
  });
});

describe("capturePageUtms inference", () => {
  const replaceState = vi.fn();
  const stubWindow = (search: string, ua: string) => {
    vi.stubGlobal("window", {
      location: {
        search,
        pathname: "/glp-1-houston/",
        hash: "",
        hostname: "beemahealth.com",
      },
      history: { state: null, replaceState },
    });
    vi.stubGlobal("navigator", { userAgent: ua });
    vi.stubGlobal("document", { referrer: "" });
  };

  beforeEach(() => {
    clearAll();
    replaceState.mockClear();
  });
  afterEach(() => {
    clearAll();
    vi.unstubAllGlobals();
  });

  it("tags the landing URL once and records diagnostics", () => {
    stubWindow("?fbclid=abc", IG_UA);
    capturePageUtms();
    expect(replaceState).toHaveBeenCalledTimes(1);
    const url = String(replaceState.mock.calls[0][2]);
    expect(url).toContain("utm_source=instagram");
    expect(url).toContain("utm_medium=paid_social");
    expect(url).toContain("fbclid=abc");
    expect(getTrafficDiagnostics()?.inferred_by).toBe("click_id");

    // Second call (SPA navigation) must not re-infer.
    capturePageUtms();
    expect(replaceState).toHaveBeenCalledTimes(1);
  });

  it("leaves URLs with real utms untouched", () => {
    stubWindow("?utm_source=meta&utm_medium=paid_social", IG_UA);
    capturePageUtms();
    expect(replaceState).not.toHaveBeenCalled();
  });
});

describe("capturePageUtms re-entrancy", () => {
  afterEach(() => {
    clearAll();
    vi.unstubAllGlobals();
  });

  it("a nested call during replaceState keeps the original diagnostics", () => {
    clearAll();
    const state = { search: "?fbclid=abc" };
    const win = {
      location: {
        get search() {
          return state.search;
        },
        pathname: "/",
        hash: "",
        hostname: "beemahealth.com",
      },
      history: {
        state: null,
        // The router's wrapped replaceState notifies synchronously.
        replaceState: (_s: unknown, _t: string, url: string) => {
          state.search = new URL(url, "https://beemahealth.com").search;
          capturePageUtms();
        },
      },
    };
    vi.stubGlobal("window", win);
    vi.stubGlobal("navigator", { userAgent: IG_UA });
    vi.stubGlobal("document", { referrer: "" });

    capturePageUtms();
    expect(getTrafficDiagnostics()?.inferred_by).toBe("click_id");
    expect(getTrafficDiagnostics()?.in_app_browser).toBe("instagram");
  });
});

describe("homepage clear-then-recapture", () => {
  afterEach(() => {
    clearAll();
    vi.unstubAllGlobals();
  });

  it("keeps the first-landing diagnostics after clearPendingUtms + recapture", () => {
    clearAll();
    const state = { search: "?fbclid=abc" };
    vi.stubGlobal("window", {
      location: {
        get search() {
          return state.search;
        },
        pathname: "/",
        hash: "",
        hostname: "beemahealth.com",
      },
      history: {
        state: null,
        replaceState: (_s: unknown, _t: string, url: string) => {
          state.search = new URL(url, "https://beemahealth.com").search;
        },
      },
    });
    vi.stubGlobal("navigator", { userAgent: IG_UA });
    vi.stubGlobal("document", { referrer: "" });

    capturePageUtms();
    // What routes/index.tsx does after createFunnelSession succeeds:
    clearPendingUtms();
    capturePageUtms();

    expect(getTrafficDiagnostics()?.inferred_by).toBe("click_id");
    expect(state.search).toContain("utm_source=instagram");
  });
});

describe("existing traffic is left exactly as it is", () => {
  // Live Meta ad destination (url_tags appended by Meta), incl. promo params.
  const LIVE_AD_SEARCH =
    "?promo-source=coupon&promo=BeemaHealth30offSildenafil&utm_source=META&utm_medium=paid_social&utm_campaign=New+Sales+campaign&utm_term=Boston+ad+set&utm_content=Sildenafil+Boston+Offer+Copy";
  const replaceState = vi.fn();
  const stub = (search: string, referrer: string, ua: string) => {
    vi.stubGlobal("window", {
      location: {
        search,
        pathname: "/sildenafil/",
        hash: "",
        hostname: "beemahealth.com",
      },
      history: { state: null, replaceState },
    });
    vi.stubGlobal("navigator", { userAgent: ua });
    vi.stubGlobal("document", { referrer });
  };
  beforeEach(() => {
    clearAll();
    replaceState.mockClear();
  });
  afterEach(() => {
    clearAll();
    vi.unstubAllGlobals();
  });

  it("live Meta ad URLs (even in the Instagram app) are untouched and send no diagnostics", () => {
    stub(LIVE_AD_SEARCH, "", IG_UA);
    capturePageUtms();
    expect(replaceState).not.toHaveBeenCalled();
    expect(getInferredTrafficDiagnostics()).toBeNull();
  });

  it("organic search (Google referrer) is untouched and sends no diagnostics", () => {
    stub("", "https://www.google.com/", SAFARI_UA);
    capturePageUtms();
    expect(replaceState).not.toHaveBeenCalled();
    expect(getInferredTrafficDiagnostics()).toBeNull();
  });

  it("true direct sends no diagnostics", () => {
    stub("", "", SAFARI_UA);
    capturePageUtms();
    expect(replaceState).not.toHaveBeenCalled();
    expect(getInferredTrafficDiagnostics()).toBeNull();
  });

  it("only an actual inference produces diagnostics", () => {
    stub("?fbclid=abc", "", IG_UA);
    capturePageUtms();
    expect(getInferredTrafficDiagnostics()?.inferred_by).toBe("click_id");
  });
});
