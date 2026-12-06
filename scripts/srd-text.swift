// The text of the SRD's PDF, each page's words in reading order, as the
// `make-*.mjs` scripts read it. On a Mac:
//
//   swift scripts/srd-text.swift <SRD.pdf> > srd.txt
import PDFKit

let args = CommandLine.arguments
guard args.count > 1, let pdf = PDFDocument(url: URL(fileURLWithPath: args[1])) else {
  fatalError("Which file is the SRD's PDF?")
}
for i in 0..<pdf.pageCount {
  print("=== PAGE \(i + 1) ===")
  print(pdf.page(at: i)?.string ?? "")
}
