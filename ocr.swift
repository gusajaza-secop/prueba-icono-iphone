// ocr.swift FOTO SALIDA.jpg : lee el texto de la foto. Quita y recorta todo desde la primera línea con datos de contacto.
import Vision
import AppKit
let a = CommandLine.arguments, img = NSImage(contentsOfFile: a[1])!.cgImage(forProposedRect: nil, context: nil, hints: nil)!
let r = VNRecognizeTextRequest(); r.recognitionLevel = .accurate; r.recognitionLanguages = ["es-ES", "en-US"]
let lee = (try? VNImageRequestHandler(cgImage: img).perform([r])) != nil
// si el equipo no puede leer, se guarda solo la parte de arriba, donde no hay datos de contacto
let H = CGFloat(img.height); var tope = lee ? H : H * 0.72; var lineas: [(CGFloat, String)] = []
for o in r.results ?? [] { lineas.append(((1 - o.boundingBox.maxY) * H, o.topCandidates(1)[0].string)) }
let quita = ["propietario", "©", "derechos", "@", "contacto", "owner:"]
for (y, t) in lineas where quita.contains(where: { t.lowercased().contains($0) }) { tope = min(tope, y - 8) }
if !lee { print("SIN LECTURA, ver la foto") }
print(lineas.filter { $0.0 < tope }.sorted { $0.0 < $1.0 }.map { $0.1 }.joined(separator: " | "))
let c = img.cropping(to: CGRect(x: 0, y: 0, width: CGFloat(img.width), height: max(tope, 50)))!, w = 420, h = c.height * 420 / c.width
let x = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
x.interpolationQuality = .high; x.draw(c, in: CGRect(x: 0, y: 0, width: w, height: h))
try! NSBitmapImageRep(cgImage: x.makeImage()!).representation(using: .jpeg, properties: [.compressionFactor: 0.6])!.write(to: URL(fileURLWithPath: a[2]))
