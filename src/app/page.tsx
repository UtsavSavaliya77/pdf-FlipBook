"use client";

import PdfFlipBook from "@/components/PDFFlipBook";

export default function Home() {
  return (
    <main className="min-h-screen flex justify-center items-center bg-white/80">
      <PdfFlipBook pdfUrl="/catalogs/Kaneriya_Catalouge.pdf" />
    </main>
  );
}