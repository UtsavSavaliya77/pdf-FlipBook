"use client";

import PdfFlipBook from "@/components/PDFFlipBook";

export default function Home() {
  return (
    <main
      className="relative min-h-screen flex justify-center items-center"
      style={{
        backgroundImage: "url('/images/bgimage.png')",
        backgroundSize: "contain",
      }}
    >
      <div className="absolute inset-0 bg-black/80" />

      <div className="relative z-10">
        <PdfFlipBook pdfUrl="/catalogs/Kaneriya_Catalouge.pdf" />
      </div>
    </main>
  );
}