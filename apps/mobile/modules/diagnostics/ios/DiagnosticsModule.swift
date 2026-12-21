import ExpoModulesCore
import MetricKit

public final class DiagnosticsModule: Module {
  private var subscriber: MetricKitSubscriber?

  public func definition() -> ModuleDefinition {
    Name("SkkuverseDiagnostics")

    Events("onReport")

    OnStartObserving("onReport") {
      let subscriber = MetricKitSubscriber { [weak self] report in
        self?.sendEvent("onReport", report)
      }
      self.subscriber = subscriber
      MXMetricManager.shared.add(subscriber)
      subscriber.replayPastReports()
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

private final class MetricKitSubscriber: NSObject, MXMetricManagerSubscriber {
  private let onReport: ([String: Any]) -> Void

  init(onReport: @escaping ([String: Any]) -> Void) {
    self.onReport = onReport
  }

  func replayPastReports() {
    let manager = MXMetricManager.shared
    didReceive(manager.pastPayloads)
    didReceive(manager.pastDiagnosticPayloads)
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

  private func deliver(_ kind: String, _ from: Date, _ to: Date, _ json: Data) {
    onReport([
      "kind": kind,
      "from": from.timeIntervalSince1970 * 1000,
      "to": to.timeIntervalSince1970 * 1000,
      "json": String(decoding: json, as: UTF8.self),
    ])
  }
}
