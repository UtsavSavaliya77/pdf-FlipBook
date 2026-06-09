"use client";

import { useState, useEffect, useRef } from "react";
import HTMLFlipBook from "react-pageflip";
import { Document, Page, pdfjs } from "react-pdf";

pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface PdfFlipBookProps {
  pdfUrl: string;
}

export default function PdfFlipBook({ pdfUrl }: PdfFlipBookProps) {
  const [numPages, setNumPages] = useState(0);
  const [pageWidth, setPageWidth] = useState(650);
  const [pageHeight, setPageHeight] = useState(920);
  const [isMobile, setIsMobile] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);

  const flipBookRef = useRef<any>(null);
  const FlipBook = HTMLFlipBook as any;
  const pages: (number | "blank")[] = [];

  if (isMobile) {
    // Mobile: show all pages normally
    for (let i = 1; i <= numPages; i++) {
      pages.push(i);
    }
  } else {
    // Desktop: insert blank page before last page
    for (let i = 1; i <= numPages; i++) {
      if (i === numPages && numPages % 2 === 1) {
        pages.push("blank");
      }

      pages.push(i);
    }
  }
  useEffect(() => {
    const updateSize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;

      const mobile = width < 768;
      setIsMobile(mobile);

      let newWidth: number;

      if (width < 425) {
        // Small mobile
        newWidth = Math.min(width - 18, 380);
      } else if (width < 768) {
        // Large mobile / tablet portrait
        newWidth = Math.min(width - 20, 600);
      } else if (width < 1200) {
        // Laptop
        newWidth = Math.min(width * 0.45, 700);
      } else {
        // Desktop
        newWidth = Math.min(width * 0.65, 1000);
      }

      let newHeight = newWidth * 1.414; // A4 page ratio

      // Desktop पर height screen से बाहर न जाए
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
              <FlipBook
                key={`${pageWidth}-${pageHeight}-${numPages}`}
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
                showPageCorners={isMobile}
                disableFlipByClick={false}
                clickEventForward={true}
                useMouseEvents={isMobile}
                swipeDistance={30}
                maxShadowOpacity={0.5}
                className="mx-auto shadow-2xl"
                style={{}}
                onFlip={(e: any) => setCurrentPage(e.data)}
              >
                {pages.map((page, index) => (
                  <div
                    key={index}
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

            {/* Desktop Controls */}
            {!isMobile && (
              <div className="mt-6 flex items-center justify-between gap-6">
                <button
                  type="button"
                  onClick={prevPage}
                  disabled={currentPage <= 0}
                  className="rounded-full bg-black px-6 py-3 text-white font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-800 transition"
                >
                  ← Previous
                </button>

                <div className="text-sm font-medium text-gray-700">
                  Page {currentPage + 1} of {numPages}
                </div>

                <button
                  type="button"
                  onClick={nextPage}
                  disabled={currentPage >= numPages - 1}
                  className="rounded-full bg-black px-6 py-3 text-white font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-800 transition"
                >
                  Next →
                </button>
              </div>
            )}

            {/* Mobile Hint */}
            {isMobile && (
              <div className="mt-4 text-sm text-gray-500">
                Swipe left or right to change page
              </div>
            )}
          </>
        )}
      </Document>
    </div>
  );
}