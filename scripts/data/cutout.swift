// Cuts a player out of a photo: finds the largest face, isolates that person and frames
// head and shoulders the same way every time. macOS 14 or newer.
//   swiftc -O scripts/data/cutout.swift -o cutout && ./cutout <input folder> <output folder>
// Prints one line per photo: "ok <name>" or "skip <name> <reason>".
import AppKit
import CoreImage
import Vision

let input = URL(fileURLWithPath: CommandLine.arguments[1]), output = URL(fileURLWithPath: CommandLine.arguments[2])
let context = CIContext()
/// Photos where something touching the player (a flag, a sponsor board) would come along with them.
let personOnly: Set = ["suryakumar-yadav"]

func cut(_ file: URL) throws -> String? {
    guard var image = CIImage(contentsOf: file, options: [.applyOrientationProperty: true]) else { return "unreadable" }
    image = image.transformed(by: CGAffineTransform(translationX: -image.extent.minX, y: -image.extent.minY))
    let size = image.extent.size, handler = VNImageRequestHandler(ciImage: image)
    let faces = VNDetectFaceRectanglesRequest(), people = VNGenerateForegroundInstanceMaskRequest()
    try handler.perform([faces, people])
    guard let face = faces.results?.max(by: { $0.boundingBox.height < $1.boundingBox.height }) else { return "no-face" }
    let box = VNImageRectForNormalizedRect(face.boundingBox, Int(size.width), Int(size.height))
    if box.height < 40 { return "face-too-small" }
    guard let mask = people.results?.first else { return "no-person" }
    // Which separated subject is this face on? Label 0 is the background.
    let labels = mask.instanceMask
    CVPixelBufferLockBaseAddress(labels, .readOnly)
    let w = CVPixelBufferGetWidth(labels), h = CVPixelBufferGetHeight(labels), row = CVPixelBufferGetBytesPerRow(labels)
    let x = min(w - 1, Int(face.boundingBox.midX * CGFloat(w))), y = min(h - 1, Int((1 - face.boundingBox.midY) * CGFloat(h)))
    let label = Int(CVPixelBufferGetBaseAddress(labels)!.assumingMemoryBound(to: UInt8.self)[y * row + x])
    CVPixelBufferUnlockBaseAddress(labels, .readOnly)
    if label == 0 { return "face-not-on-subject" }
    var person = CIImage(cvPixelBuffer: try mask.generateMaskedImage(ofInstances: [label], from: handler, croppedToInstancesExtent: false))
    if personOnly.contains(file.deletingPathExtension().lastPathComponent) {
        let body = VNGeneratePersonSegmentationRequest(); body.qualityLevel = .accurate
        try handler.perform([body])
        if let buffer = body.results?.first?.pixelBuffer {
            let matte = CIImage(cvPixelBuffer: buffer), fit = CGAffineTransform(scaleX: size.width / matte.extent.width, y: size.height / matte.extent.height)
            person = person.applyingFilter("CIBlendWithMask", parameters: [kCIInputBackgroundImageKey: CIImage.empty(), kCIInputMaskImageKey: matte.transformed(by: fit)])
        }
    }
    let unit = box.height, bottom = box.minY - unit * 2.3
    if bottom < -unit * 2.4 { return "cropped-too-tight" }
    let frame = CGRect(x: box.midX - unit * 2.1, y: max(0, bottom), width: unit * 4.2, height: box.maxY + unit * 0.8 - max(0, bottom))
    // Fill the canvas from the bottom edge, but always keep room for the shoulders.
    let canvas = CGRect(x: 0, y: 0, width: 640, height: 640), scale = min(640 / frame.height, 640 / (unit * 2.7))
    let placed = person.cropped(to: frame).transformed(by: CGAffineTransform(translationX: -box.midX, y: -frame.minY)).transformed(by: CGAffineTransform(scaleX: scale, y: scale)).transformed(by: CGAffineTransform(translationX: 320, y: 0))
    let final = placed.composited(over: CIImage(color: .clear).cropped(to: canvas)).cropped(to: canvas)
    try context.writePNGRepresentation(of: final, to: output.appendingPathComponent(file.deletingPathExtension().lastPathComponent + ".png"), format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
    return nil
}

try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
for file in try FileManager.default.contentsOfDirectory(at: input, includingPropertiesForKeys: nil).sorted(by: { $0.path < $1.path }) where !file.lastPathComponent.hasPrefix(".") {
    autoreleasepool {
        let name = file.deletingPathExtension().lastPathComponent
        do { if let reason = try cut(file) { print("skip", name, reason) } else { print("ok", name) } } catch { print("skip", name, "failed") }
    }
}
