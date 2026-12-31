// @vitest-environment happy-dom
import { createElement, act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PatientStoryVideo } from "@/landing-variants/template/PatientStoryVideo";
import {
  PATIENT_STORY_IFRAME_TITLE,
  PATIENT_STORY_YOUTUBE_ID,
  PATIENT_STORY_YOUTUBE_ORIGIN,
  patientStoryEmbedSrc,
} from "@/landing-variants/template/story";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const FRAME_WIDTH = 350;
const FRAME_HEIGHT = 197;

function stubFrameBox() {
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get() {
      return FRAME_WIDTH;
    },
  });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    get() {
      return FRAME_HEIGHT;
    },
  });
  HTMLElement.prototype.getBoundingClientRect =
    function getBoundingClientRect() {
      return {
        width: FRAME_WIDTH,
        height: FRAME_HEIGHT,
        top: 0,
        left: 0,
        bottom: FRAME_HEIGHT,
        right: FRAME_WIDTH,
        x: 0,
        y: 0,
        toJSON() {
          return {};
        },
      };
    };
}

describe("PatientStoryVideo", () => {
  let host: HTMLDivElement;
  let root: Root;
  const originalRect = HTMLElement.prototype.getBoundingClientRect;
  const originalWidth = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "clientWidth",
  );
  const originalHeight = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "clientHeight",
  );

  beforeEach(() => {
    stubFrameBox();
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    host.remove();
    HTMLElement.prototype.getBoundingClientRect = originalRect;
    if (originalWidth) {
      Object.defineProperty(
        HTMLElement.prototype,
        "clientWidth",
        originalWidth,
      );
    }
    if (originalHeight) {
      Object.defineProperty(
        HTMLElement.prototype,
        "clientHeight",
        originalHeight,
      );
    }
  });

  it("fills the 16:9 frame after play with pixel iframe dimensions", () => {
    act(() => {
      root.render(
        createElement(PatientStoryVideo, { videoId: PATIENT_STORY_YOUTUBE_ID }),
      );
    });

    const play = host.querySelector("button");
    expect(play).not.toBeNull();
    act(() => {
      play?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const iframe = host.querySelector("iframe");
    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute("width")).toBe(String(FRAME_WIDTH));
    expect(iframe?.getAttribute("height")).toBe(String(FRAME_HEIGHT));
    expect(iframe?.style.width).toBe(`${FRAME_WIDTH}px`);
    expect(iframe?.style.height).toBe(`${FRAME_HEIGHT}px`);
    expect(iframe?.getAttribute("width")).not.toBe("100%");
    expect(iframe?.getAttribute("height")).not.toBe("100%");
    expect(iframe?.getAttribute("title")).toBe(PATIENT_STORY_IFRAME_TITLE);
    expect(iframe?.getAttribute("src")).toBe(
      patientStoryEmbedSrc(PATIENT_STORY_YOUTUBE_ID, window.location.origin),
    );
    expect(iframe?.getAttribute("src")).toContain("playsinline=1");
    expect(iframe?.getAttribute("src")).toContain("enablejsapi=1");
  });

  it("asks the YouTube player to match the measured frame after load", () => {
    act(() => {
      root.render(
        createElement(PatientStoryVideo, { videoId: PATIENT_STORY_YOUTUBE_ID }),
      );
    });

    const play = host.querySelector("button");
    act(() => {
      play?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    const iframe = host.querySelector("iframe");
    expect(iframe).not.toBeNull();
    const postMessage = vi.fn();
    Object.defineProperty(iframe, "contentWindow", {
      configurable: true,
      value: { postMessage },
    });

    act(() => {
      iframe?.dispatchEvent(new Event("load"));
    });

    const setSizeCall = postMessage.mock.calls.find(([payload]) => {
      if (typeof payload !== "string") return false;
      const parsed = JSON.parse(payload) as { func?: string };
      return parsed.func === "setSize";
    });
    expect(setSizeCall).toBeTruthy();
    expect(JSON.parse(String(setSizeCall?.[0]))).toEqual({
      event: "command",
      func: "setSize",
      args: [FRAME_WIDTH, FRAME_HEIGHT],
    });
    expect(setSizeCall?.[1]).toBe(PATIENT_STORY_YOUTUBE_ORIGIN);
  });
});
