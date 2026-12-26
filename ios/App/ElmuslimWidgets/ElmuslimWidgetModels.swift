import Foundation

struct ElmuslimWidgetPrayerItem: Codable, Hashable {
    let name: String
    let time: String
    let isNext: Bool
}

struct ElmuslimWidgetSnapshot: Codable {
    let updatedAtMs: Double
    let cityName: String
    let hijriDate: String
    let qiblaBearing: Int
    let qiblaCardinal: String
    let nextPrayerName: String
    let nextPrayerCountdown: String
    let prayers: [ElmuslimWidgetPrayerItem]
    let wirdDone: Int
    let wirdGoal: Int
    let mushafPage: Int
    let prayersTrackedToday: Int
    let dailyAyahAr: String
    let dailyAyahRef: String

    static let appGroupId = "group.app.elmuslim"
    static let storageKey = "elmuslim_widget_snapshot_v1"

    static let placeholder = ElmuslimWidgetSnapshot(
        updatedAtMs: Date().timeIntervalSince1970 * 1000,
        cityName: "مكة المكرمة",
        hijriDate: "١٤٤٨ هـ",
        qiblaBearing: 136,
        qiblaCardinal: "ج.شرق",
        nextPrayerName: "العصر",
        nextPrayerCountdown: "01:18:24",
        prayers: [
            ElmuslimWidgetPrayerItem(name: "الفجر", time: "04:52", isNext: false),
            ElmuslimWidgetPrayerItem(name: "الظهر", time: "12:08", isNext: false),
            ElmuslimWidgetPrayerItem(name: "العصر", time: "03:28", isNext: true),
            ElmuslimWidgetPrayerItem(name: "المغرب", time: "05:54", isNext: false),
            ElmuslimWidgetPrayerItem(name: "العشاء", time: "07:14", isNext: false)
        ],
        wirdDone: 8,
        wirdGoal: 20,
        mushafPage: 120,
        prayersTrackedToday: 3,
        dailyAyahAr: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ",
        dailyAyahRef: "الرعد: ٢٨"
    )

    static func load() -> ElmuslimWidgetSnapshot {
        guard let defaults = UserDefaults(suiteName: appGroupId),
              let raw = defaults.string(forKey: storageKey),
              let data = raw.data(using: .utf8),
              let decoded = try? JSONDecoder().decode(ElmuslimWidgetSnapshot.self, from: data) else {
            return .placeholder
        }
        return decoded
    }
}
