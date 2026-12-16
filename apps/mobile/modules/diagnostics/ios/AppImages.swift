import Foundation
import MachO

/// WHY: a call stack names an image by UUID and may leave its name out, and only native code can say
/// which images are the app's own.
enum AppImages {
  static func loaded() -> [[String: String]] {
    // QUIRK(ios): dyld and Bundle spell the container path differently (/private/var and /var), so the
    // match is on the bundle's own folder name.
    let bundleFolder = "/\(Bundle.main.bundleURL.lastPathComponent)/"
    return (0..<_dyld_image_count()).compactMap { index in
      guard
        let path = _dyld_get_image_name(index).map({ String(cString: $0) }),
        path.contains(bundleFolder),
        let header = _dyld_get_image_header(index),
        let uuid = uuid(of: header)
      else { return nil }
      return ["name": (path as NSString).lastPathComponent, "uuid": uuid.uuidString]
    }
  }

  private static func uuid(of header: UnsafePointer<mach_header>) -> UUID? {
    let image = UnsafeRawPointer(header)
    let commandCount = image.load(as: mach_header_64.self).ncmds
    var command = image + MemoryLayout<mach_header_64>.size
    for _ in 0..<commandCount {
      let current = command.load(as: load_command.self)
      if current.cmd == UInt32(LC_UUID) {
        return UUID(uuid: command.load(as: uuid_command.self).uuid)
      }
      command += Int(current.cmdsize)
    }
    return nil
  }
}
