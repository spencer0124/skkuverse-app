import ExpoModulesCore
import MetricKit

/// WHY: it hands a report over as the system wrote it and reads nothing inside it, so what the app
/// extracts changes over the air and only a new kind of report needs a store build.
/// SEE: docs/explanation/diagnostics.md
public final class DiagnosticsModule: Module {
  private var subscriber: MetricKitSubscriber?

  public func definition() -> ModuleDefinition {
    Name("SkkuverseDiagnostics")

    Events("onReport")

    // WHY: the system keeps undelivered reports, so subscribing after launch loses none.
    OnStartObserving("onReport") {
      let subscriber = MetricKitSubscriber { [weak self] report in
        self?.sendEvent("onReport", report)
      }
      self.subscriber = subscriber
      let manager = MXMetricManager.shared
      manager.add(subscriber)
      // QUIRK(ios): after a JavaScript reload this process has already been handed its reports, and no
      // document says a second subscriber gets them again. JavaScript drops the repeats.
      subscriber.didReceive(manager.pastPayloads)
      subscriber.didReceive(manager.pastDiagnosticPayloads)
    }

    OnStopObserving("onReport") {
      self.unsubscribe()
    }

    OnDestroy {
      self.unsubscribe()
    }

    Function("getAppImages") {
      AppImages.loaded()
    }
  }

  private func unsubscribe() {
    guard let subscriber else { return }
    MXMetricManager.shared.remove(subscriber)
    self.subscriber = nil
  }
}

/// QUIRK(ios): MXMetricManager holds its subscribers weakly, so the module keeps this one alive.
private final class MetricKitSubscriber: NSObject, MXMetricManagerSubscriber {
  private let onReport: ([String: Any]) -> Void

  init(onReport: @escaping ([String: Any]) -> Void) {
    self.onReport = onReport
  }

  func didReceive(_ payloads: [MXMetricPayload]) {
    for payload in payloads {
      deliver("MXMetricPayload", payload.timeStampBegin, payload.timeStampEnd, payload.jsonRepresentation())
    }
  }

  func didReceive(_ payloads: [MXDiagnosticPayload]) {
    for payload in payloads {
      deliver("MXDiagnosticPayload", payload.timeStampBegin, payload.timeStampEnd, payload.jsonRepresentation())
    }
  }

  /// QUIRK(ios): the JSON writes its two timestamps in local time with no zone, so the window travels beside it.
  private func deliver(_ kind: String, _ from: Date, _ to: Date, _ json: Data) {
    onReport([
      "kind": kind,
      "from": from.timeIntervalSince1970 * 1000,
      "to": to.timeIntervalSince1970 * 1000,
      "json": String(decoding: json, as: UTF8.self),
    ])
  }
}
