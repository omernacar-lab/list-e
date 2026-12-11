Pod::Spec.new do |s|
  s.name           = 'ListeWidgetBridge'
  s.version        = '1.0.0'
  s.summary        = 'List-e widget veri köprüsü'
  s.description    = 'Uygulamanın listeyi App Group üzerinden iOS widget\'ına aktarmasını sağlar.'
  s.author         = ''
  s.homepage       = 'https://github.com/omernacar-lab/list-e'
  # Uygulamanın en düşük iOS sürümüyle aynı olmalı; daha yüksek olursa autolinking modülü sessizce atlar
  s.platform       = :ios, '15.1'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
