"use client";

import { useEffect, useRef, useState, forwardRef } from "react";
import HTMLFlipBook from "react-pageflip";
import { Document, Page, pdfjs } from "react-pdf";

pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface PdfFlipBookProps {
  pdfUrl: string;
}

const BookPage = forwardRef<
  HTMLDivElement,
  {
    pageNumber: number;
    width: number;
  }
>(({ pageNumber, width }, ref) => {
  return (
    <div
      ref={ref}
      className="bg-white flex items-center justify-center overflow-hidden"
    >
      <Page
  pageNumber={pageNumber}
  width={Math.floor(width * 1)}
  renderTextLayer={false}
  renderAnnotationLayer={false}
/>
    </div>
  );
});

BookPage.displayName = "BookPage";

export default function PdfFlipBook({ pdfUrl }: PdfFlipBookProps) {
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [bookWidth, setBookWidth] = useState(500);
  const [bookHeight, setBookHeight] = useState(700);
  const [isMobile, setIsMobile] = useState(false);

  const flipBookRef = useRef<any>(null);
  const FlipBook = HTMLFlipBook as any;

  useEffect(() => {
    const updateSize = () => {
      const width = window.innerWidth;
      const mobile = width < 768;
    
      setIsMobile(mobile);
    
      if (mobile) {
        setBookWidth(Math.min(width - 20, 300));
        setBookHeight(420);
      } else {
        setBookWidth(400);
        setBookHeight(565);
      }
    };

    updateSize();

    window.addEventListener("resize", updateSize);

    return () => {
      window.removeEventListener("resize", updateSize);
    };
  }, []);

  const onDocumentLoadSuccess = ({
    numPages,
  }: {
    numPages: number;
  }) => {
    setNumPages(numPages);
  };

  const nextPage = () => {
    flipBookRef.current?.pageFlip()?.flipNext();
  };

  const prevPage = () => {
    flipBookRef.current?.pageFlip()?.flipPrev();
  };

  const onFlip = (e: any) => {
    setCurrentPage(e.data + 1);
  };

  return (
    <div className="w-full flex flex-col items-center py-6">
      <Document
        file={pdfUrl}
        onLoadSuccess={onDocumentLoadSuccess}
        loading={
          <div className="text-lg font-medium">
            Loading PDF...
          </div>
        }
      >
        {numPages > 0 && (
          <>
            <div
  className="shadow-2xl overflow-hidden"
  style={{
    width: bookWidth,
    height: bookHeight,
  }}
>
              <FlipBook
                ref={flipBookRef}
                width={bookWidth}
                height={bookHeight}
                size="stretch"
                autoSize={true}
                minWidth={280}
                maxWidth={1200}
                minHeight={400}
                maxHeight={1600}
                drawShadow
                flippingTime={800}
                usePortrait={false}
                startPage={0}
                startZIndex={0}
                maxShadowOpacity={0.5}
                showCover={false}
                mobileScrollSupport={true}
                swipeDistance={30}
                showPageCorners={false}
                clickEventForward
                useMouseEvents={false}
                onFlip={onFlip}
                className=""
                style={{}}
              >
                {Array.from({ length: numPages }, (_, index) => (
                  <BookPage
                    key={index + 1}
                    pageNumber={index + 1}
                    width={bookWidth}
                  />
                ))}
              </FlipBook>
            </div>

            {!isMobile && (
              <div className="mt-6 flex items-center gap-6">
                <button
                  onClick={prevPage}
                  disabled={currentPage === 1}
                  className="px-6 py-3 rounded-full bg-black text-white disabled:opacity-40"
                >
                  ← Previous
                </button>

                <div className="font-medium">
                  Page {currentPage} of {numPages}
                </div>

                <button
                  onClick={nextPage}
                  disabled={currentPage === numPages}
                  className="px-6 py-3 rounded-full bg-black text-white disabled:opacity-40"
                >
                  Next →
                </button>
              </div>
            )}

            {isMobile && (
              <div className="mt-4 text-sm text-gray-500">
                Swipe left/right to turn pages
              </div>
            )}
          </>
        )}
      </Document>
    </div>
  );
}