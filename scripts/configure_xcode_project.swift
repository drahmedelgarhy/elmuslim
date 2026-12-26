import Foundation

// Pure Swift Xcode project configurator for ELMUSLIM (app.elmuslim)
// Zero Ruby, Zero Fastlane, Zero CocoaPods — conforms strictly to xcode-project-setup skill.

let fm = FileManager.default
let repoRoot = URL(fileURLWithPath: fm.currentDirectoryPath)
let pbxprojURL = repoRoot.appendingPathComponent("ios/App/App.xcodeproj/project.pbxproj")
let appDirURL = repoRoot.appendingPathComponent("ios/App/App")

guard var pbx = try? String(contentsOf: pbxprojURL, encoding: .utf8) else {
    fputs("ERROR: Could not read \(pbxprojURL.path)\n", stderr)
    exit(1)
}

func deterministicHexID(_ seed: String) -> String {
    var h1: UInt64 = 0xCBF29CE484222325
    var h2: UInt64 = 0x84222325CBF29CE4
    for b in seed.utf8 {
        h1 ^= UInt64(b)
        h1 &*= 0x100000001B3
        h2 &+= UInt64(b) &* 0x9E3779B97F4A7C15
        h2 ^= (h2 >> 27)
    }
    let hex = String(format: "%012llX%012llX", h1 & 0xFFFFFFFFFFFF, h2 & 0xFFFFFFFFFFFF)
    return String(hex.prefix(24))
}

func ensureResourceInTarget(fileName: String, fileType: String, addToResourcesPhase: Bool) {
    let fileURL = appDirURL.appendingPathComponent(fileName)
    guard fm.fileExists(atPath: fileURL.path) else {
        print("[configure_xcode_project] Skipping optional missing file: \(fileName)")
        return
    }
    if pbx.contains("/* \(fileName) */") {
        print("[configure_xcode_project] Already linked: \(fileName)")
        return
    }

    let fileRefID = deterministicHexID("fileref:\(fileName)")
    let buildFileID = deterministicHexID("buildfile:\(fileName)")

    // 1. PBXFileReference
    let fileRefLine = "\t\t\(fileRefID) /* \(fileName) */ = {isa = PBXFileReference; lastKnownFileType = \(fileType); path = \"\(fileName)\"; sourceTree = \"<group>\"; };\n/* End PBXFileReference section */"
    pbx = pbx.replacingOccurrences(of: "/* End PBXFileReference section */", with: fileRefLine)

    // 2. Add to App PBXGroup (504EC3061FED79650016851F /* App */)
    let groupAnchor = "504EC3131FED79650016851F /* Info.plist */,"
    if pbx.contains(groupAnchor) {
        pbx = pbx.replacingOccurrences(
            of: groupAnchor,
            with: "\(groupAnchor)\n\t\t\t\t\(fileRefID) /* \(fileName) */,"
        )
    }

    // 3. Add to PBXBuildFile + PBXResourcesBuildPhase if bundled resource
    if addToResourcesPhase {
        let buildFileLine = "\t\t\(buildFileID) /* \(fileName) in Resources */ = {isa = PBXBuildFile; fileRef = \(fileRefID) /* \(fileName) */; };\n/* End PBXBuildFile section */"
        pbx = pbx.replacingOccurrences(of: "/* End PBXBuildFile section */", with: buildFileLine)

        let resAnchor = "50379B232058CBB4000EE86E /* capacitor.config.json in Resources */,"
        if pbx.contains(resAnchor) {
            pbx = pbx.replacingOccurrences(
                of: resAnchor,
                with: "\(resAnchor)\n\t\t\t\t\(buildFileID) /* \(fileName) in Resources */,"
            )
        }
    }
    print("[configure_xcode_project] Linked \(fileName) (resourcesPhase=\(addToResourcesPhase))")
}

// Link PrivacyInfo.xcprivacy, GoogleService-Info.plist (bundled resources) & App.entitlements (fileRef only)
ensureResourceInTarget(fileName: "PrivacyInfo.xcprivacy", fileType: "text.plist.xml", addToResourcesPhase: true)
ensureResourceInTarget(fileName: "GoogleService-Info.plist", fileType: "text.plist.xml", addToResourcesPhase: true)
ensureResourceInTarget(fileName: "App.entitlements", fileType: "text.plist.entitlements", addToResourcesPhase: false)

// Link localized InfoPlist.strings VariantGroup (ar & en)
if !pbx.contains("/* InfoPlist.strings */") {
    let variantGroupID = deterministicHexID("variantgroup:InfoPlist.strings")
    let arRefID = deterministicHexID("fileref:ar.lproj/InfoPlist.strings")
    let enRefID = deterministicHexID("fileref:en.lproj/InfoPlist.strings")
    let buildID = deterministicHexID("buildfile:InfoPlist.strings")

    let refs = """
    \t\t\(arRefID) /* ar */ = {isa = PBXFileReference; lastKnownFileType = text.plist.strings; name = ar; path = ar.lproj/InfoPlist.strings; sourceTree = "<group>"; };
    \t\t\(enRefID) /* en */ = {isa = PBXFileReference; lastKnownFileType = text.plist.strings; name = en; path = en.lproj/InfoPlist.strings; sourceTree = "<group>"; };
    /* End PBXFileReference section */
    """
    pbx = pbx.replacingOccurrences(of: "/* End PBXFileReference section */", with: refs)

    let variantEntry = """
    \t\t\(variantGroupID) /* InfoPlist.strings */ = {
    \t\t\tisa = PBXVariantGroup;
    \t\t\tchildren = (
    \t\t\t\t\(arRefID) /* ar */,
    \t\t\t\t\(enRefID) /* en */,
    \t\t\t);
    \t\t\tname = InfoPlist.strings;
    \t\t\tsourceTree = "<group>";
    \t\t};
    /* End PBXVariantGroup section */
    """
    pbx = pbx.replacingOccurrences(of: "/* End PBXVariantGroup section */", with: variantEntry)

    let groupAnchor = "504EC3131FED79650016851F /* Info.plist */,"
    pbx = pbx.replacingOccurrences(of: groupAnchor, with: "\(groupAnchor)\n\t\t\t\t\(variantGroupID) /* InfoPlist.strings */,")

    let buildLine = "\t\t\(buildID) /* InfoPlist.strings in Resources */ = {isa = PBXBuildFile; fileRef = \(variantGroupID) /* InfoPlist.strings */; };\n/* End PBXBuildFile section */"
    pbx = pbx.replacingOccurrences(of: "/* End PBXBuildFile section */", with: buildLine)

    let resAnchor = "50379B232058CBB4000EE86E /* capacitor.config.json in Resources */,"
    pbx = pbx.replacingOccurrences(of: resAnchor, with: "\(resAnchor)\n\t\t\t\t\(buildID) /* InfoPlist.strings in Resources */,")
}

// Ensure Arabic region is registered in knownRegions & developmentRegion
pbx = pbx.replacingOccurrences(of: "developmentRegion = en;", with: "developmentRegion = ar;")
if !pbx.contains("\t\t\t\tar,\n") {
    pbx = pbx.replacingOccurrences(
        of: "knownRegions = (\n\t\t\t\ten,",
        with: "knownRegions = (\n\t\t\t\tar,\n\t\t\t\ten,"
    )
}

// Update deployment target, bundle ID, version, entitlements, and team ID (3WY9H6TDR5)
pbx = pbx.replacingOccurrences(of: "IPHONEOS_DEPLOYMENT_TARGET = 15.0;", with: "IPHONEOS_DEPLOYMENT_TARGET = 16.0;")
pbx = pbx.replacingOccurrences(of: "MARKETING_VERSION = 1.0;", with: "MARKETING_VERSION = 2.1.0;")
pbx = pbx.replacingOccurrences(of: "MARKETING_VERSION = 2.0.0;", with: "MARKETING_VERSION = 2.1.0;")
pbx = pbx.replacingOccurrences(of: "MARKETING_VERSION = 2.0.1;", with: "MARKETING_VERSION = 2.1.0;")
pbx = pbx.replacingOccurrences(of: "MARKETING_VERSION = 2.0.2;", with: "MARKETING_VERSION = 2.1.0;")
pbx = pbx.replacingOccurrences(of: "MARKETING_VERSION = 2.0.3;", with: "MARKETING_VERSION = 2.1.0;")
pbx = pbx.replacingOccurrences(of: "CURRENT_PROJECT_VERSION = 1;", with: "CURRENT_PROJECT_VERSION = 20011;")
pbx = pbx.replacingOccurrences(of: "CURRENT_PROJECT_VERSION = 20001;", with: "CURRENT_PROJECT_VERSION = 20011;")
pbx = pbx.replacingOccurrences(of: "CURRENT_PROJECT_VERSION = 20004;", with: "CURRENT_PROJECT_VERSION = 20011;")
pbx = pbx.replacingOccurrences(of: "CURRENT_PROJECT_VERSION = 20005;", with: "CURRENT_PROJECT_VERSION = 20011;")
pbx = pbx.replacingOccurrences(of: "CURRENT_PROJECT_VERSION = 20006;", with: "CURRENT_PROJECT_VERSION = 20011;")
pbx = pbx.replacingOccurrences(of: "CURRENT_PROJECT_VERSION = 20007;", with: "CURRENT_PROJECT_VERSION = 20011;")
pbx = pbx.replacingOccurrences(of: "CURRENT_PROJECT_VERSION = 20008;", with: "CURRENT_PROJECT_VERSION = 20011;")
pbx = pbx.replacingOccurrences(of: "CURRENT_PROJECT_VERSION = 20010;", with: "CURRENT_PROJECT_VERSION = 20011;")
if !pbx.contains("OTHER_LDFLAGS = (\n\t\t\t\t\t\"$(inherited)\",\n\t\t\t\t\t\"-ObjC\",") {
    pbx = pbx.replacingOccurrences(
        of: "PRODUCT_BUNDLE_IDENTIFIER = app.elmuslim;",
        with: "OTHER_LDFLAGS = (\n\t\t\t\t\t\"$(inherited)\",\n\t\t\t\t\t\"-ObjC\",\n\t\t\t\t);\n\t\t\t\tPRODUCT_BUNDLE_IDENTIFIER = app.elmuslim;"
    )
}
pbx = pbx.replacingOccurrences(of: "\"-D\" \"COCOAPODS\" ", with: "")

if !pbx.contains("CODE_SIGN_ENTITLEMENTS = App/App.entitlements;") {
    pbx = pbx.replacingOccurrences(
        of: "INFOPLIST_FILE = App/Info.plist;",
        with: "CODE_SIGN_ENTITLEMENTS = App/App.entitlements;\n\t\t\t\tDEVELOPMENT_TEAM = 3WY9H6TDR5;\n\t\t\t\tINFOPLIST_FILE = App/Info.plist;"
    )
}

try pbx.write(to: pbxprojURL, atomically: true, encoding: .utf8)
print("[configure_xcode_project] Successfully updated App.xcodeproj (app.elmuslim, v2.0.0 / 20001, Team 3WY9H6TDR5)")
