"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import HTMLFlipBook from "react-pageflip";
import { Document, Page, pdfjs } from "react-pdf";

pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface PdfFlipBookProps {
  pdfUrl: string;
}

type BookPage = number | "blank";

type SpecialTransition =
  | "openingFrontCover"
  | "closingFrontCover"
  | "openingBackCover"
  | "closingBackCover"
  | null;

const FLIPPING_TIME = 1000;
const PAGE_FLIP_SOUND = "/sounds/flip-f.mp3";

export default function PdfFlipBook({ pdfUrl }: PdfFlipBookProps) {
  const [numPages, setNumPages] = useState(0);
  const [pageWidth, setPageWidth] = useState(650);
  const [pageHeight, setPageHeight] = useState(920);
  const [isMobile, setIsMobile] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);

  const [specialTransition, setSpecialTransition] =
    useState<SpecialTransition>(null);

  const flipBookRef = useRef<any>(null);

  // Sound refs
  const flipSoundRef = useRef<HTMLAudioElement | null>(null);
  const soundUnlockedRef = useRef(false);
  const lastSoundTimeRef = useRef(0);

  const FlipBook = HTMLFlipBook as any;

  const pages: BookPage[] = useMemo(() => {
    const bookPages: BookPage[] = [];

    if (!numPages) return bookPages;

    if (isMobile) {
      for (let i = 1; i <= numPages; i++) {
        bookPages.push(i);
      }

      return bookPages;
    }

    // Front cover
    bookPages.push(1);

    // Inner pages
    for (let i = 2; i < numPages; i++) {
      bookPages.push(i);
    }

    // Add blank if needed so back cover becomes single page
    if (numPages > 1 && numPages % 2 === 1) {
      bookPages.push("blank");
    }

    // Back cover
    if (numPages > 1) {
      bookPages.push(numPages);
    }

    return bookPages;
  }, [numPages, isMobile]);

  useEffect(() => {
    const updateSize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;

      const mobile = width < 768;
      setIsMobile(mobile);

      let newWidth: number;

      if (width < 425) {
        newWidth = Math.min(width - 18, 380);
      } else if (width < 768) {
        newWidth = Math.min(width - 20, 600);
      } else if (width < 1200) {
        newWidth = Math.min(width * 0.45, 700);
      } else {
        newWidth = Math.min(width * 0.65, 1000);
      }

      let newHeight = newWidth * 1.414;

      if (!mobile && newHeight > height * 0.8) {
        newHeight = height * 0.8;
        newWidth = newHeight / 1.414;
      }

      setPageWidth(Math.floor(newWidth));
      setPageHeight(Math.floor(newHeight));
    };

    updateSize();
    window.addEventListener("resize", updateSize);

    return () => {
      window.removeEventListener("resize", updateSize);
    };
  }, []);

  useEffect(() => {
    flipSoundRef.current?.load();
  }, []);

  const unlockFlipSound = () => {
    const audio = flipSoundRef.current;

    if (!audio || soundUnlockedRef.current) return;

    audio.muted = true;
    audio.volume = 0;

    audio
      .play()
      .then(() => {
        audio.pause();
        audio.currentTime = 0;
        audio.muted = false;
        audio.volume = 0.75;
        soundUnlockedRef.current = true;
      })
      .catch(() => {
        audio.muted = false;
        audio.volume = 0.75;
      });
  };

  const playFlipSound = () => {
    const audio = flipSoundRef.current;

    if (!audio) return;

    const now = Date.now();

    // Prevent double sound
    if (now - lastSoundTimeRef.current < 300) return;

    lastSoundTimeRef.current = now;

    try {
      audio.pause();
      audio.currentTime = 0;
      audio.muted = false;
      audio.volume = 0.75;

      audio.play().catch((error) => {
        console.warn("Page flip sound blocked or failed:", error);
      });
    } catch (error) {
      console.warn("Page flip sound error:", error);
    }
  };

  const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    setCurrentPage(0);
    setSpecialTransition(null);
  };

  const handleFlip = (e: any) => {
    // Mobile swipe sound
    if (isMobile) {
      playFlipSound();
    }

    setCurrentPage(e.data);
    setSpecialTransition(null);
  };

  const getPageFlip = () => {
    return flipBookRef.current?.pageFlip?.();
  };

  const isFirstPage = currentPage <= 0;
  const isLastPage = currentPage >= pages.length - 1;

  const isFrontCoverPage = !isMobile && currentPage === 0;
  const isBackCoverPage = !isMobile && currentPage >= pages.length - 1;

  const isFirstInnerSpread = !isMobile && currentPage > 0 && currentPage <= 1;

  const lastSpreadStartIndex = Math.max(1, pages.length - 3);

  const isLastInnerSpread =
    !isMobile &&
    pages.length > 1 &&
    currentPage >= lastSpreadStartIndex &&
    currentPage < pages.length - 1;

  const nextPage = () => {
    const pageFlip = getPageFlip();

    if (!pageFlip || specialTransition) return;

    playFlipSound();

    // Cover -> first spread
    if (!isMobile && currentPage === 0) {
      setSpecialTransition("openingFrontCover");

      requestAnimationFrame(() => {
        pageFlip.flipNext("bottom");
      });

      return;
    }

    // Last spread -> back cover
    if (!isMobile && isLastInnerSpread) {
      setSpecialTransition("openingBackCover");

      requestAnimationFrame(() => {
        pageFlip.flipNext("bottom");
      });

      return;
    }

    pageFlip.flipNext("bottom");
  };

  const prevPage = () => {
    const pageFlip = getPageFlip();

    if (!pageFlip || specialTransition) return;

    playFlipSound();

    // First spread -> cover
    if (!isMobile && isFirstInnerSpread) {
      setSpecialTransition("closingFrontCover");

      requestAnimationFrame(() => {
        pageFlip.flipPrev("bottom");
      });

      return;
    }

    // Back cover -> last spread
    if (!isMobile && isBackCoverPage) {
      setSpecialTransition("closingBackCover");

      requestAnimationFrame(() => {
        pageFlip.flipPrev("bottom");
      });

      return;
    }

    pageFlip.flipPrev("bottom");
  };

  const getCurrentPdfPage = () => {
    const page = pages[currentPage];

    if (typeof page === "number") {
      return page;
    }

    const previousPage = pages[currentPage - 1];

    if (typeof previousPage === "number") {
      return previousPage;
    }

    return 1;
  };

  const bookShiftX = (() => {
    if (isMobile) return 0;

    if (specialTransition === "openingFrontCover") {
      return 0;
    }

    if (specialTransition === "closingFrontCover") {
      return -pageWidth / 2;
    }

    if (specialTransition === "openingBackCover") {
      return pageWidth / 2;
    }

    if (specialTransition === "closingBackCover") {
      return 0;
    }

    if (isFrontCoverPage) {
      return -pageWidth / 2;
    }

    if (isBackCoverPage) {
      return pageWidth / 2;
    }

    return 0;
  })();

  return (
    <div
      className="w-full flex flex-col items-center justify-center py-6 md:py-10"
      onPointerDown={unlockFlipSound}
      onTouchStart={unlockFlipSound}
      onMouseDown={unlockFlipSound}
    >
      <audio
        ref={flipSoundRef}
        src={PAGE_FLIP_SOUND}
        preload="auto"
        playsInline
        onError={(event) => {
          console.warn("Page flip sound failed to load:", event);
        }}
      />

      <Document
        file={pdfUrl}
        onLoadSuccess={onDocumentLoadSuccess}
        loading={<div className="text-lg font-medium">Loading PDF...</div>}
        error={<div className="text-red-500">Failed to load PDF.</div>}
      >
        {numPages > 0 && (
          <>
            <div
              className="relative flex justify-center items-center w-full overflow-visible"
              style={{
                touchAction: isMobile ? "pan-y" : "auto",
              }}
            >
              <div
                style={{
                  transform: `translateX(${bookShiftX}px)`,
                  transition: `transform ${FLIPPING_TIME}ms cubic-bezier(0.18, 0.72, 0.2, 1)`,
                  willChange: "transform",
                }}
              >
                <FlipBook
                  key={`${pageWidth}-${pageHeight}-${numPages}-${isMobile}`}
                  ref={flipBookRef}
                  width={pageWidth}
                  height={pageHeight}
                  size="fixed"
                  minWidth={300}
                  maxWidth={1400}
                  minHeight={520}
                  maxHeight={2000}
                  drawShadow={true}
                  flippingTime={FLIPPING_TIME}
                  usePortrait={isMobile}
                  startPage={0}
                  showCover={!isMobile}
                  mobileScrollSupport={false}
                  maxShadowOpacity={0.5}
                  showPageCorners={isMobile}
                  disableFlipByClick={!isMobile}
                  clickEventForward={isMobile}
                  useMouseEvents={isMobile}
                  swipeDistance={isMobile ? 30 : 0}
                  className="mx-auto"
                  style={{}}
                  onFlip={handleFlip}
                >
                  {pages.map((page, index) => (
                    <div
                      key={`${page}-${index}`}
                      className="bg-white flex items-center justify-center overflow-hidden"
                      style={{
                        width: pageWidth,
                        height: pageHeight,
                      }}
                    >
                      {page === "blank" ? (
                        <div className="w-full h-full bg-white" />
                      ) : (
                        <Page
                          pageNumber={page}
                          width={pageWidth}
                          renderTextLayer={false}
                          renderAnnotationLayer={false}
                        />
                      )}
                    </div>
                  ))}
                </FlipBook>
              </div>
            </div>

            {!isMobile && (
              <div className="mt-6 flex items-center justify-between gap-6">
                      <button
                  type="button"
                  onPointerDown={unlockFlipSound}
                  onClick={prevPage}
                  disabled={isFirstPage || Boolean(specialTransition)}
                  className="rounded-full bg-black px-6 py-3 text-white font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-black transition"
                >
                  ← Previous
                </button>


                <div className="text-sm font-medium text-white">
                  Page {getCurrentPdfPage()} of {numPages}
                </div>
                <button
                  type="button"
                  onPointerDown={unlockFlipSound}
                  onClick={nextPage}
                  disabled={isLastPage || Boolean(specialTransition)}
                  className="rounded-full bg-black px-6 py-3 text-white font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-black transition"
                >
                  Next →
                </button>
              </div>
            )}

            {isMobile && (
              <div className="mt-4 text-sm text-white">
                Swipe left or right to change page
              </div>
            )}
          </>
        )}
      </Document>
    </div>
  );
}