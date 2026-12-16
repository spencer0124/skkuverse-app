Pod::Spec.new do |s|
  s.name           = 'SkkuverseDiagnostics'
  s.version        = '1.0.0'
  s.summary        = "Hands the operating system's own reports to JavaScript."
  s.homepage       = 'https://github.com/spencer0124/skkuverse-app'
  s.license        = 'Apache-2.0'
  s.author         = 'Skkuverse'
  s.platforms      = { :ios => '16.4' }
  s.source         = { :path => '.' }
  s.static_framework = true
  s.swift_version  = '5.9'

  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'MetricKit'
  s.source_files   = '**/*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
