// The text of the SRD's PDF, each page's words in reading order, as the
// `make-*.mjs` scripts read it. On a Mac:
//
//   swift scripts/srd-text.swift <SRD.pdf> > srd.txt
//
// With a second file named, it also writes there where each line begins across the page, in
// points from the page's left edge, one number for each line of the text (nothing for an empty
// line). The text itself has no mark where a paragraph begins; the PDF sets the first line of
// each paragraph in a little, and `make-spells.mjs` reads that from these numbers:
//
//   swift scripts/srd-text.swift <SRD.pdf> srd-x.txt > srd.txt
import PDFKit

let args = CommandLine.arguments
guard args.count > 1, let pdf = PDFDocument(url: URL(fileURLWithPath: args[1])) else {
  fatalError("Which file is the SRD's PDF?")
}
var starts: [String] = []
for i in 0..<pdf.pageCount {
  print("=== PAGE \(i + 1) ===")
  let page = pdf.page(at: i)
  let text = page?.string ?? ""
  print(text)
  guard args.count > 2 else { continue }
  starts.append("")
  // The same lines that were just printed, each by where it is in the page's text.
  let whole = text as NSString
  var at = 0
  for line in text.components(separatedBy: "\n") {
    let length = (line as NSString).length
    var x = ""
    if length > 0, let page = page, let found = page.selection(for: NSRange(location: at, length: length)) {
      let box = found.bounds(for: page)
      if box.width > 0 { x = String(Int(box.minX.rounded())) }
    }
    starts.append(x)
    at += length + 1
  }
  _ = whole
}
if args.count > 2 {
  try! (starts.joined(separator: "\n") + "\n").write(toFile: args[2], atomically: true, encoding: .utf8)
}
