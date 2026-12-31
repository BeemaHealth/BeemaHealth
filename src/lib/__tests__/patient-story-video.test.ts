// @vitest-environment happy-dom
import { createElement, act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PatientStoryVideo } from "@/landing-variants/template/PatientStoryVideo";
import { PATIENT_STORY_YOUTUBE_ID } from "@/landing-variants/template/story";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe("PatientStoryVideo", () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    host.remove();
  });

  it("fills the 16:9 frame after play instead of leaving a default iframe box", () => {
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
    const width = iframe?.getAttribute("width") ?? "";
    const height = iframe?.getAttribute("height") ?? "";
    expect(width === "100%" || Number(width) > 0).toBe(true);
    expect(height === "100%" || Number(height) > 0).toBe(true);
    expect(iframe?.className).toContain("h-full");
    expect(iframe?.className).toContain("w-full");
    expect(
      iframe?.style.width === "100%" || iframe?.style.width.endsWith("px"),
    ).toBe(true);
    expect(
      iframe?.style.height === "100%" || iframe?.style.height.endsWith("px"),
    ).toBe(true);
    expect(iframe?.getAttribute("src")).toContain(
      `youtube-nocookie.com/embed/${PATIENT_STORY_YOUTUBE_ID}`,
    );
    expect(iframe?.getAttribute("src")).toContain("playsinline=1");
  });
});
