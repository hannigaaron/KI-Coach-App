# Legt das Ziel "daevo Widget" im Xcode Projekt an. Idempotent: ein zweiter
# Lauf ändert nichts. Gebraucht wird das Gem xcodeproj (`gem install xcodeproj`,
# bei CocoaPods ist es schon da).
#
#   ruby apps/ios/widget-anlegen.rb
#
# Was es tut: ein Widget Extension Ziel mit den Quellen aus apps/ios/widget,
# Bundle Kennung de.daevo.app.widget, iOS 17 (die Auswahl der Inhalte und die
# Knöpfe im Widget brauchen App Intents), die App Group group.de.daevo.app an
# App und Widget, das Widget in die App eingebettet. Was es nicht kann: ein Team
# wählen. Das stellst du in Xcode je Ziel unter Signing & Capabilities ein.
require 'xcodeproj'
require 'fileutils'

HIER = File.expand_path(__dir__)
PROJEKT = File.join(HIER, 'ios', 'App', 'App.xcodeproj')
QUELLE = File.join(HIER, 'widget', 'daevo Widget')
GRUPPE = 'group.de.daevo.app'
NAME = 'daevo Widget'
BUNDLE = 'de.daevo.app.widget'

proj = Xcodeproj::Project.open(PROJEKT)
app = proj.targets.find { |t| t.name == 'App' } or abort 'Ziel "App" fehlt im Projekt.'

def entitlements_schreiben(pfad)
  FileUtils.mkdir_p(File.dirname(pfad))
  vorhanden = File.exist?(pfad) ? Xcodeproj::Plist.read_from_path(pfad) : {}
  vorhanden['com.apple.security.application-groups'] = [GRUPPE]
  Xcodeproj::Plist.write_to_path(vorhanden, pfad)
end

# Die App braucht die Gruppe, sonst schreibt UhrPlugin.widgetStand ins Leere.
entitlements_schreiben(File.join(HIER, 'ios', 'App', 'App', 'App.entitlements'))
entitlements_schreiben(File.join(QUELLE, "#{NAME}.entitlements"))

# Das Widget liest UserDefaults der App Group. Apple verlangt für diese API
# einen Grund im Privacy Manifest jedes Pakets, das sie nutzt, auch einer
# Erweiterung. Ohne das Manifest meldet App Store Connect nach dem Hochladen
# "Missing API declaration".
def manifest_sicherstellen(proj, ziel, gruppe_pfad)
  pfad = File.join(gruppe_pfad, 'PrivacyInfo.xcprivacy')
  inhalt = {
    'NSPrivacyTracking' => false,
    'NSPrivacyTrackingDomains' => [],
    'NSPrivacyCollectedDataTypes' => [],
    'NSPrivacyAccessedAPITypes' => [{
      'NSPrivacyAccessedAPIType' => 'NSPrivacyAccessedAPICategoryUserDefaults',
      'NSPrivacyAccessedAPITypeReasons' => ['CA92.1', '1C8F.1'],
    }],
  }
  Xcodeproj::Plist.write_to_path(inhalt, pfad) unless File.exist?(pfad)
  gruppe = proj.main_group.children.find { |g| g.display_name == NAME }
  return unless gruppe
  ref = gruppe.files.find { |f| f.display_name == 'PrivacyInfo.xcprivacy' } || gruppe.new_file('PrivacyInfo.xcprivacy')
  ziel.resources_build_phase.add_file_reference(ref, true) unless ziel.resources_build_phase.files_references.include?(ref)
end

vorhanden = proj.targets.find { |t| t.name == NAME }
if vorhanden
  manifest_sicherstellen(proj, vorhanden, QUELLE)
  proj.save
  puts "Ziel \"#{NAME}\" gibt es schon. Entitlements und Privacy Manifest sind aktuell."
  exit
end

widget = proj.new_target(:app_extension, NAME, :ios, '17.0', nil, :swift)

# Die Quellen bleiben, wo sie sind, im Repository neben der Uhr. Der Pfad ist
# relativ zum Ordner des Projekts (apps/ios/ios/App).
gruppe = proj.main_group.new_group(NAME, '../../widget/daevo Widget')
swift = gruppe.new_file('DaevoWidget.swift')
widget.add_file_references([swift])
gruppe.new_file('Info.plist')
gruppe.new_file("#{NAME}.entitlements")

widget.add_system_frameworks(%w[WidgetKit SwiftUI AppIntents])

app_einstellung = lambda do |schluessel|
  konf = app.build_configurations.first
  konf.build_settings[schluessel]
end

widget.build_configurations.each do |konf|
  s = konf.build_settings
  s['PRODUCT_BUNDLE_IDENTIFIER'] = BUNDLE
  s['PRODUCT_NAME'] = '$(TARGET_NAME)'
  s['INFOPLIST_FILE'] = "#{NAME}/Info.plist".sub(NAME, '../../widget/daevo Widget')
  s['GENERATE_INFOPLIST_FILE'] = 'YES'
  s['INFOPLIST_KEY_CFBundleDisplayName'] = 'daevo'
  s['INFOPLIST_KEY_NSHumanReadableCopyright'] = ''
  s['CODE_SIGN_ENTITLEMENTS'] = "../../widget/daevo Widget/#{NAME}.entitlements"
  s['CODE_SIGN_STYLE'] = 'Automatic'
  s['IPHONEOS_DEPLOYMENT_TARGET'] = '17.0'
  s['TARGETED_DEVICE_FAMILY'] = '1,2'
  s['SWIFT_VERSION'] = '5.0'
  s['SKIP_INSTALL'] = 'YES'
  s['LD_RUNPATH_SEARCH_PATHS'] = ['$(inherited)', '@executable_path/Frameworks', '@executable_path/../../Frameworks']
  s['MARKETING_VERSION'] = app_einstellung.call('MARKETING_VERSION') || '1.0'
  s['CURRENT_PROJECT_VERSION'] = app_einstellung.call('CURRENT_PROJECT_VERSION') || '1'
  team = app_einstellung.call('DEVELOPMENT_TEAM')
  s['DEVELOPMENT_TEAM'] = team if team
end

# In die App einbetten und als Abhängigkeit eintragen.
app.add_dependency(widget)
einbetten = app.new_copy_files_build_phase('Embed Foundation Extensions')
einbetten.symbol_dst_subfolder_spec = :plug_ins
datei = einbetten.add_file_reference(widget.product_reference, true)
datei.settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }

manifest_sicherstellen(proj, widget, QUELLE)
proj.save
puts "Ziel \"#{NAME}\" angelegt. In Xcode bei App und #{NAME} unter Signing & Capabilities das Team wählen."
