import WidgetKit
import SwiftUI

// MARK: - Brand Palette (Authentic elmuslim Sanctuary Colors — Zero Ads per Guideline 2.5.18)

private enum ElmuslimBrand {
    static let deep = Color(red: 6 / 255, green: 56 / 255, blue: 42 / 255)
    static let emerald = Color(red: 11 / 255, green: 94 / 255, blue: 71 / 255)
    static let mint = Color(red: 167 / 255, green: 243 / 255, blue: 208 / 255)
    static let gold = Color(red: 232 / 255, green: 192 / 255, blue: 110 / 255)
    static let sage = Color(red: 238 / 255, green: 244 / 255, blue: 241 / 255)
}

struct ElmuslimWidgetEntry: TimelineEntry {
    let date: Date
    let snapshot: ElmuslimWidgetSnapshot
}

struct ElmuslimProvider: TimelineProvider {
    func placeholder(in context: Context) -> ElmuslimWidgetEntry {
        ElmuslimWidgetEntry(date: Date(), snapshot: .placeholder)
    }

    func getSnapshot(in context: Context, completion: @escaping (ElmuslimWidgetEntry) -> Void) {
        completion(ElmuslimWidgetEntry(date: Date(), snapshot: .load()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<ElmuslimWidgetEntry>) -> Void) {
        let entry = ElmuslimWidgetEntry(date: Date(), snapshot: .load())
        let nextRefresh = Calendar.current.date(byAdding: .minute, value: 15, to: Date()) ?? Date().addingTimeInterval(900)
        completion(Timeline(entries: [entry], policy: .after(nextRefresh)))
    }
}

// MARK: - 1. Prayer Times Widget (Small, Medium, Lock Screen Rectangular)

struct PrayerTimesWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: ElmuslimWidgetEntry

    var body: some View {
        switch family {
        case .systemMedium:
            mediumBody
                .containerBackground(for: .widget) {
                    LinearGradient(colors: [ElmuslimBrand.deep, ElmuslimBrand.emerald], startPoint: .topLeading, endPoint: .bottomTrailing)
                }
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 2) {
                Text("\(entry.snapshot.nextPrayerName) • \(entry.snapshot.cityName)")
                    .font(.caption.bold())
                Text(entry.snapshot.nextPrayerCountdown)
                    .font(.headline.monospacedDigit())
                Text("القبلة \(entry.snapshot.qiblaBearing)°")
                    .font(.caption2)
                    .opacity(0.85)
            }
            .containerBackground(for: .widget) { Color.clear }
        default:
            smallBody
                .containerBackground(for: .widget) {
                    LinearGradient(colors: [ElmuslimBrand.deep, ElmuslimBrand.emerald], startPoint: .topLeading, endPoint: .bottomTrailing)
                }
        }
    }

    private var smallBody: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Image(systemName: "clock.fill")
                    .font(.caption)
                    .foregroundStyle(ElmuslimBrand.gold)
                Text("الصلاة القادمة")
                    .font(.caption2.bold())
                    .foregroundStyle(.white.opacity(0.85))
                Spacer()
            }
            Spacer(minLength: 0)
            Text(entry.snapshot.nextPrayerName)
                .font(.title2.bold())
                .foregroundStyle(.white)
            Text(entry.snapshot.nextPrayerCountdown)
                .font(.subheadline.bold().monospacedDigit())
                .foregroundStyle(ElmuslimBrand.mint)
            HStack(spacing: 4) {
                Image(systemName: "location.fill")
                    .font(.system(size: 9))
                Text(entry.snapshot.cityName)
                    .font(.caption2)
                    .lineLimit(1)
            }
            .foregroundStyle(.white.opacity(0.75))
        }
        .padding(2)
        .widgetURL(URL(string: "app.elmuslim://open?view=qibla"))
    }

    private var mediumBody: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(entry.snapshot.cityName)
                        .font(.caption.bold())
                        .foregroundStyle(.white.opacity(0.85))
                    Text("\(entry.snapshot.nextPrayerName) • \(entry.snapshot.nextPrayerCountdown)")
                        .font(.headline.bold().monospacedDigit())
                        .foregroundStyle(.white)
                }
                Spacer()
                Text("القبلة \(entry.snapshot.qiblaBearing)°")
                    .font(.caption2.bold())
                    .padding(.horizontal, 8)
                    .padding(.vertical, 4)
                    .background(Color.white.opacity(0.14))
                    .foregroundStyle(ElmuslimBrand.mint)
                    .clipShape(Capsule())
            }

            HStack(spacing: 6) {
                ForEach(entry.snapshot.prayers.prefix(5), id: \.name) { p in
                    VStack(spacing: 3) {
                        Text(p.name)
                            .font(.system(size: 10.5, weight: .bold))
                        Text(p.time)
                            .font(.system(size: 11, weight: .heavy).monospacedDigit())
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 7)
                    .background(p.isNext ? Color.white : Color.white.opacity(0.1))
                    .foregroundStyle(p.isNext ? ElmuslimBrand.deep : Color.white)
                    .clipShape(RoundedRectangle(cornerRadius: 11, style: .continuous))
                }
            }
        }
        .padding(2)
        .widgetURL(URL(string: "app.elmuslim://open?view=qibla"))
    }
}

struct PrayerTimesWidget: Widget {
    let kind: String = "ElmuslimPrayerTimesWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ElmuslimProvider()) { entry in
            PrayerTimesWidgetView(entry: entry)
        }
        .configurationDisplayName("مواقيت الصلاة | Prayer Times")
        .description("عرض الصلاة القادمة والعدّاد ومواقيت الصلوات الخمس لمدينتك.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
    }
}

// MARK: - 2. Qibla Bearing Widget (Small & Lock Screen Circular — taps straight into Live 3D Compass)

struct QiblaBearingWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: ElmuslimWidgetEntry

    var body: some View {
        switch family {
        case .accessoryCircular:
            ZStack {
                Circle().stroke(lineWidth: 2).opacity(0.35)
                Image(systemName: "location.north.fill")
                    .rotationEffect(.degrees(Double(entry.snapshot.qiblaBearing)))
                    .offset(y: -6)
                Text("\(entry.snapshot.qiblaBearing)°")
                    .font(.system(size: 10, weight: .bold).monospacedDigit())
                    .offset(y: 9)
            }
            .containerBackground(for: .widget) { Color.clear }
        default:
            VStack(spacing: 6) {
                HStack {
                    Text("القبلة")
                        .font(.caption.bold())
                        .foregroundStyle(ElmuslimBrand.deep)
                    Spacer()
                    Text(entry.snapshot.qiblaCardinal)
                        .font(.caption2.bold())
                        .foregroundStyle(ElmuslimBrand.emerald)
                }
                ZStack {
                    Circle()
                        .fill(ElmuslimBrand.sage)
                        .frame(width: 70, height: 70)
                    Circle()
                        .stroke(ElmuslimBrand.emerald.opacity(0.25), lineWidth: 1.5)
                        .frame(width: 70, height: 70)
                    Image(systemName: "location.north.line.fill")
                        .font(.system(size: 28, weight: .bold))
                        .foregroundStyle(ElmuslimBrand.emerald)
                        .rotationEffect(.degrees(Double(entry.snapshot.qiblaBearing)))
                }
                Text("\(entry.snapshot.qiblaBearing)° • \(entry.snapshot.cityName)")
                    .font(.caption2.bold().monospacedDigit())
                    .foregroundStyle(ElmuslimBrand.deep)
                    .lineLimit(1)
            }
            .padding(2)
            .containerBackground(for: .widget) { Color.white }
            .widgetURL(URL(string: "app.elmuslim://open?view=qibla"))
        }
    }
}

struct QiblaBearingWidget: Widget {
    let kind: String = "ElmuslimQiblaWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ElmuslimProvider()) { entry in
            QiblaBearingWidgetView(entry: entry)
        }
        .configurationDisplayName("زاوية القبلة | Qibla Bearing")
        .description("اتجاه الكعبة المشرفة لمدينتك مع فتح البوصلة 3D الحية بلمسة واحدة.")
        .supportedFamilies([.systemSmall, .accessoryCircular])
    }
}

// MARK: - 3. Quran Wird & Daily Ayah Widget (Small, Medium, Lock Screen Inline)

struct QuranWirdWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: ElmuslimWidgetEntry

    private var ratio: Double {
        guard entry.snapshot.wirdGoal > 0 else { return 0 }
        return min(1.0, Double(entry.snapshot.wirdDone) / Double(entry.snapshot.wirdGoal))
    }

    var body: some View {
        switch family {
        case .accessoryInline:
            Text("ورد القرآن: \(entry.snapshot.wirdDone)/\(entry.snapshot.wirdGoal) • \(entry.snapshot.nextPrayerName)")
                .containerBackground(for: .widget) { Color.clear }
        case .systemSmall:
            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Image(systemName: "book.closed.fill")
                        .foregroundStyle(ElmuslimBrand.emerald)
                    Text("ورد اليوم")
                        .font(.caption.bold())
                        .foregroundStyle(ElmuslimBrand.deep)
                }
                Spacer(minLength: 0)
                Text("\(entry.snapshot.wirdDone) / \(entry.snapshot.wirdGoal)")
                    .font(.title2.bold().monospacedDigit())
                    .foregroundStyle(ElmuslimBrand.deep)
                ProgressView(value: ratio)
                    .tint(ElmuslimBrand.emerald)
                Text("صفحة \(entry.snapshot.mushafPage) من المصحف")
                    .font(.caption2)
                    .foregroundStyle(.secondary)
            }
            .padding(2)
            .containerBackground(for: .widget) { ElmuslimBrand.sage }
            .widgetURL(URL(string: "app.elmuslim://open?view=quran"))
        default:
            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    Text("آية اليوم")
                        .font(.caption2.bold())
                        .padding(.horizontal, 8)
                        .padding(.vertical, 3)
                        .background(ElmuslimBrand.emerald.opacity(0.12))
                        .foregroundStyle(ElmuslimBrand.emerald)
                        .clipShape(Capsule())
                    Spacer()
                    Text("ورد: \(entry.snapshot.wirdDone)/\(entry.snapshot.wirdGoal)")
                        .font(.caption2.bold().monospacedDigit())
                        .foregroundStyle(ElmuslimBrand.deep)
                }
                Text("﴿ \(entry.snapshot.dailyAyahAr) ﴾")
                    .font(.system(size: 16, weight: .bold, design: .serif))
                    .foregroundStyle(ElmuslimBrand.deep)
                    .multilineTextAlignment(.trailing)
                    .frame(maxWidth: .infinity, alignment: .trailing)
                    .lineLimit(2)
                ProgressView(value: ratio)
                    .tint(ElmuslimBrand.emerald)
                HStack {
                    Text(entry.snapshot.dailyAyahRef)
                        .font(.caption2.bold())
                        .foregroundStyle(ElmuslimBrand.emerald)
                    Spacer()
                    Text("المصحف • ص \(entry.snapshot.mushafPage)")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }
            }
            .padding(2)
            .containerBackground(for: .widget) { Color.white }
            .widgetURL(URL(string: "app.elmuslim://open?view=quran"))
        }
    }
}

struct QuranWirdWidget: Widget {
    let kind: String = "ElmuslimQuranWirdWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ElmuslimProvider()) { entry in
            QuranWirdWidgetView(entry: entry)
        }
        .configurationDisplayName("ورد القرآن وآية اليوم | Quran & Wird")
        .description("تابع وردك اليومي واقرأ آية اليوم مباشرة من الشاشة الرئيسية.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryInline])
    }
}

// MARK: - Bundle Entry Point

@main
struct ElmuslimWidgetBundle: WidgetBundle {
    var body: some Widget {
        PrayerTimesWidget()
        QiblaBearingWidget()
        QuranWirdWidget()
    }
}
