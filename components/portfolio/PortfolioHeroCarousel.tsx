"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PortfolioHeroSlide } from "@/lib/portfolioHeroSlides";
import styles from "./PortfolioHeroCarousel.module.css";

const slideTransition = {
  duration: 0.8,
  ease: [0.22, 1, 0.36, 1] as const,
};

export default function PortfolioHeroCarousel({ slides }: { slides: PortfolioHeroSlide[] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isPageVisible, setIsPageVisible] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [allImagesFailed, setAllImagesFailed] = useState(false);
  const [hasAvailableNextSlide, setHasAvailableNextSlide] = useState(true);
  const failedSlideIds = useRef(new Set<string>());
  const decodedImageUrls = useRef(new Map<string, string>());
  const pendingImageLoads = useRef(new Map<string, Promise<string>>());
  const navigationRequest = useRef(0);
  const isMounted = useRef(true);
  const slideCount = slides.length;
  const activeIndex = slideCount ? currentIndex % slideCount : 0;
  const currentSlide = slides[activeIndex];
  const slideSignature = slides.map((slide) => slide.cacheKey).join("|");
  const autoplayEnabled =
    slideCount > 1 &&
    hasAvailableNextSlide &&
    !isHovered &&
    isPageVisible &&
    !prefersReducedMotion &&
    !allImagesFailed;

  const prepareSlideImage = useCallback((slide: PortfolioHeroSlide): Promise<string> => {
    const decodedUrl = decodedImageUrls.current.get(slide.cacheKey);
    if (decodedUrl) return Promise.resolve(decodedUrl);

    const pendingLoad = pendingImageLoads.current.get(slide.cacheKey);
    if (pendingLoad) return pendingLoad;

    const load = (async () => {
      const response = await fetch(slide.src, { cache: "no-store" });
      if (!response.ok) throw new Error(`Image request failed with status ${response.status}.`);

      const objectUrl = URL.createObjectURL(await response.blob());
      const image = new window.Image();
      image.decoding = "async";
      image.src = objectUrl;
      try {
        await image.decode();
      } catch (error) {
        URL.revokeObjectURL(objectUrl);
        throw error;
      }
      if (!isMounted.current) {
        URL.revokeObjectURL(objectUrl);
        throw new Error("The carousel was unmounted before the image finished decoding.");
      }

      decodedImageUrls.current.set(slide.cacheKey, objectUrl);
      return objectUrl;
    })();

    pendingImageLoads.current.set(slide.cacheKey, load);
    void load.then(
      () => pendingImageLoads.current.delete(slide.cacheKey),
      () => pendingImageLoads.current.delete(slide.cacheKey)
    );
    return load;
  }, []);

  const markSlideFailed = useCallback((slide: PortfolioHeroSlide) => {
    failedSlideIds.current.add(slide.cacheKey);
    const objectUrl = decodedImageUrls.current.get(slide.cacheKey);
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      decodedImageUrls.current.delete(slide.cacheKey);
    }
    if (failedSlideIds.current.size >= slideCount) {
      setAllImagesFailed(true);
    }
  }, [slideCount]);

  const advanceToNextAvailable = useCallback(async (startIndex: number) => {
    if (slideCount < 2) return;
    const requestId = ++navigationRequest.current;

    for (let offset = 0; offset < slideCount; offset += 1) {
      const targetIndex = (startIndex + offset) % slideCount;
      if (targetIndex === activeIndex) continue;
      const targetSlide = slides[targetIndex];
      if (!targetSlide || failedSlideIds.current.has(targetSlide.cacheKey)) continue;

      try {
        await prepareSlideImage(targetSlide);
      } catch (error) {
        if (requestId !== navigationRequest.current) return;
        console.error(`[portfolio carousel] Could not load original image ${targetSlide.id}:`, error);
        markSlideFailed(targetSlide);
        continue;
      }

      if (requestId !== navigationRequest.current) return;
      setCurrentIndex(targetIndex);
      return;
    }

    if (requestId === navigationRequest.current) setHasAvailableNextSlide(false);
  }, [activeIndex, markSlideFailed, prepareSlideImage, slideCount, slides]);

  const releaseUnusedImageUrls = useCallback(() => {
    const keep = new Set<string>();
    if (currentSlide) keep.add(currentSlide.cacheKey);
    for (let offset = 1; offset < slideCount; offset += 1) {
      const nextSlide = slides[(activeIndex + offset) % slideCount];
      if (nextSlide && !failedSlideIds.current.has(nextSlide.cacheKey)) {
        keep.add(nextSlide.cacheKey);
        break;
      }
    }

    for (const [slideId, objectUrl] of decodedImageUrls.current) {
      if (keep.has(slideId)) continue;
      URL.revokeObjectURL(objectUrl);
      decodedImageUrls.current.delete(slideId);
    }
  }, [activeIndex, currentSlide, slideCount, slides]);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(preference.matches);
    updatePreference();
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    const updateVisibility = () => setIsPageVisible(document.visibilityState === "visible");
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      navigationRequest.current += 1;
      for (const objectUrl of decodedImageUrls.current.values()) URL.revokeObjectURL(objectUrl);
      decodedImageUrls.current.clear();
    };
  }, []);

  useEffect(() => {
    failedSlideIds.current.clear();
    setAllImagesFailed(false);
    setHasAvailableNextSlide(true);
    setCurrentIndex((index) => slideCount ? index % slideCount : 0);
  }, [slideCount, slideSignature]);

  useEffect(() => {
    if (slideCount < 2 || allImagesFailed) return;
    for (let offset = 1; offset < slideCount; offset += 1) {
      const nextSlide = slides[(activeIndex + offset) % slideCount];
      if (!nextSlide || failedSlideIds.current.has(nextSlide.cacheKey)) continue;
      void prepareSlideImage(nextSlide).catch((error: unknown) => {
        if (isMounted.current) {
          console.error(`[portfolio carousel] Could not preload original image ${nextSlide.id}:`, error);
        }
      });
      return;
    }
  }, [activeIndex, allImagesFailed, prepareSlideImage, slideCount, slides]);

  useEffect(() => {
    if (!autoplayEnabled) return;
    const timer = window.setTimeout(() => {
      void advanceToNextAvailable(activeIndex + 1);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [activeIndex, advanceToNextAvailable, autoplayEnabled]);

  function handleImageError(slideId: string) {
    if (failedSlideIds.current.has(currentSlide?.cacheKey || "")) return;
    console.error(`[portfolio carousel] The browser could not display original image ${slideId}.`);
    const failedSlide = slides.find((slide) => slide.id === slideId);
    if (!failedSlide) return;
    markSlideFailed(failedSlide);
    if (currentSlide?.cacheKey === failedSlide.cacheKey && slideCount > 1) {
      void advanceToNextAvailable(activeIndex + 1);
    }
  }

  if (slideCount === 0) return null;

  const image = currentSlide && !allImagesFailed ? (
    <Image
      src={decodedImageUrls.current.get(currentSlide.cacheKey) ?? currentSlide.src}
      alt={currentSlide.alt}
      fill
      unoptimized
      decoding="async"
      className={styles.image}
      style={{
        objectPosition: `${currentSlide.focalX}% ${currentSlide.focalY}%`,
        transform: `scale(${currentSlide.zoom})`,
      }}
      {...(
        activeIndex === 0 && !decodedImageUrls.current.has(currentSlide.cacheKey)
          ? { preload: true }
          : { loading: "eager" as const }
      )}
      onError={() => handleImageError(currentSlide.id)}
    />
  ) : null;

  return (
    <div
      className={styles.carousel}
      role="region"
      aria-label="Client project image slideshow"
      aria-roledescription={slideCount > 1 ? "carousel" : undefined}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={styles.frame}>
        {image ? (
          slideCount === 1 ? (
            image
          ) : (
            <AnimatePresence initial={false} mode="sync" onExitComplete={releaseUnusedImageUrls}>
              <motion.div
                key={currentSlide?.cacheKey}
                className={styles.slide}
                variants={{
                  enter: {
                    x: prefersReducedMotion ? 0 : "8%",
                    opacity: 0,
                    scale: 0.995,
                    rotateY: prefersReducedMotion ? 0 : 2,
                  },
                  center: { x: "0%", opacity: 1, scale: 1, rotateY: 0 },
                  exit: {
                    x: prefersReducedMotion ? 0 : "-8%",
                    opacity: 0,
                    scale: 0.995,
                    rotateY: prefersReducedMotion ? 0 : -2,
                  },
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={prefersReducedMotion ? { duration: 0 } : slideTransition}
              >
                {image}
              </motion.div>
            </AnimatePresence>
          )
        ) : (
          <div className={styles.imageFallback} role="status">
            <span>Project images are temporarily unavailable.</span>
          </div>
        )}
      </div>

    </div>
  );
}
