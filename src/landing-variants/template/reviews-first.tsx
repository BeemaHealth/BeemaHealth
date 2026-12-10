import { createContext, useContext, type ComponentType } from "react";

/**
 * The reviews-first layout test: short hero line, review strip and quotes up
 * top, pricing before the story video and physicians. Off by default, so every
 * existing variant renders as before. Shared layouts read the flag; a variant
 * turns it on with `withReviewsFirst`.
 */
const ReviewsFirstContext = createContext(false);

export function useReviewsFirst() {
  return useContext(ReviewsFirstContext);
}

export function withReviewsFirst(Base: ComponentType): ComponentType {
  return function ReviewsFirstVariant() {
    return (
      <ReviewsFirstContext.Provider value={true}>
        <Base />
      </ReviewsFirstContext.Provider>
    );
  };
}
