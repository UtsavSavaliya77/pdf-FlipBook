"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import HTMLFlipBook from "react-pageflip";
import { Document, Page, pdfjs } from "react-pdf";

pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface PdfFlipBookProps {
  pdfUrl: string;
}

type BookPage = number | "blank";

export default function PdfFlipBook({ pdfUrl }: PdfFlipBookProps) {
  const [numPages, setNumPages] = useState(0);
  const [pageWidth, setPageWidth] = useState(650);
  const [pageHeight, setPageHeight] = useState(920);
  const [isMobile, setIsMobile] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);

  const flipBookRef = useRef<any>(null);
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

    // Desktop: first page should act as centered cover
    bookPages.push(1);

    // Desktop: middle pages should act as normal spread
    for (let i = 2; i < numPages; i++) {
      bookPages.push(i);
    }

    // Add blank before last page if needed,
    // so last page becomes single centered back cover
    if (numPages > 1 && numPages % 2 === 1) {
      bookPages.push("blank");
    }

    // Desktop: last page should act as centered back cover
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

  const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    setCurrentPage(0);
  };

  const nextPage = () => {
    const pageFlip = flipBookRef.current?.pageFlip?.();

    if (!pageFlip) return;

    pageFlip.flipNext("bottom");
  };

  const prevPage = () => {
    const pageFlip = flipBookRef.current?.pageFlip?.();

    if (!pageFlip) return;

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

  const isFirstPage = currentPage <= 0;
  const isLastPage = currentPage >= pages.length - 1;

  const isCoverPage = !isMobile && currentPage === 0;
  const isBackCoverPage = !isMobile && currentPage >= pages.length - 1;

  const bookShiftX = isCoverPage
    ? -pageWidth / 2
    : isBackCoverPage
      ? pageWidth / 2
      : 0;

  return (
    <div className="w-full flex flex-col items-center justify-center py-6 md:py-10">
      <Document
        file={pdfUrl}
        onLoadSuccess={onDocumentLoadSuccess}
        loading={
          <div className="text-lg font-medium">
            Loading PDF...
          </div>
        }
        error={
          <div className="text-red-500">
            Failed to load PDF.
          </div>
        }
      >
        {numPages > 0 && (
          <>
            <div
              className="relative flex justify-center items-center w-full overflow-hidden"
              style={{
                touchAction: isMobile ? "pan-y" : "auto",
              }}
            >
              <div
                style={{
                  transform: `translateX(${bookShiftX}px)`,
                  transition: "transform 0.35s ease",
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
                  flippingTime={1000}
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
                  className="mx-auto shadow-2xl"
                  style={{}}
                  onFlip={(e: any) => setCurrentPage(e.data)}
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
                  onClick={prevPage}
                  disabled={isFirstPage}
                  className="rounded-full bg-black px-6 py-3 text-white font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-black transition"
                >
                  ← Previous
                </button>

                <div className="text-sm font-medium text-white">
                  Page {getCurrentPdfPage()} of {numPages}
                </div>

                <button
                  type="button"
                  onClick={nextPage}
                  disabled={isLastPage}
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