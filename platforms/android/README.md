# Indonesia Fintech Logos — Android

Android library (`idn-finlogos`) for the [Indonesia Fintech Logos](https://github.com/hafidznoor/idn-finlogos) catalog — Indonesian fintech & financial institution logos: banks, e-wallets, payment gateways, switching networks, regulators, and more.

**629 logos · 25 categories · zero runtime dependencies · raw SVG assets**

[![Support on Lemon Squeezy](https://img.shields.io/badge/Support-Lemon%20Squeezy-FFC233?logo=lemonsqueezy&logoColor=white)](https://hafidznoor.lemonsqueezy.com/checkout/buy/f2b81ada-e8a9-4e29-b35c-7b7249b78404)

## Install

### Maven Central

```kotlin
dependencies {
    implementation("io.github.hafidznoor:idn-finlogos:2.6.0")
}
```

### JitPack

The original 2.6.0 tag fails to build on JitPack because Gradle cannot resolve the signing exclusion. Use the commit below for the 2.6.0 catalog and Android API. For the signed release with the exact version number, use Maven Central above.

```kotlin
// settings.gradle.kts
dependencyResolutionManagement {
    repositories {
        maven { url = uri("https://jitpack.io") }
    }
}

// app/build.gradle.kts
dependencies {
    implementation("com.github.hafidznoor:idn-finlogos:845825f")
}
```

## Render a logo

The library ships raw SVGs as Android assets. The de-facto modern way to render SVG on Android is **Coil 2** with the SVG decoder:

```kotlin
// build.gradle.kts
dependencies {
    implementation("io.coil-kt:coil-compose:2.6.0")
    implementation("io.coil-kt:coil-svg:2.6.0")
}
```

```kotlin
import androidx.compose.runtime.*
import coil.ImageLoader
import coil.compose.AsyncImage
import coil.decode.SvgDecoder
import com.hafidznoor.idnfinlogos.IdnFinLogos

@Composable
fun BcaLogo() {
    val context = LocalContext.current
    val loader = remember {
        ImageLoader.Builder(context)
            .components { add(SvgDecoder.Factory()) }
            .build()
    }
    val bca = IdnFinLogos.get("bca") ?: return

    AsyncImage(
        model = "file:///android_asset/${bca.assetPath}",
        imageLoader = loader,
        contentDescription = bca.name,
    )
}
```

For classic Views, [AndroidSVG](https://bigbadaboom.github.io/androidsvg/) works the same way — open the asset stream and parse.

## Browse the catalog

```kotlin
IdnFinLogos.all                          // all 629 logos
IdnFinLogos.categories                   // 25 categories
IdnFinLogos.byCategory("bank-logo")      // 167 banks
IdnFinLogos.get("gopay")                 // single lookup
IdnFinLogos.search("syariah")            // fuzzy match: name / slug / aliases
```

Read optional brand history from `LogoMeta.brandInfo`. A missing value means
the catalogue has no recorded history. The successor is a canonical slug.
The original lookup still returns its own asset, including for merged and
discontinued brands.

```kotlin
val logo = IdnFinLogos.get("bri-old")
val status = logo?.brandInfo?.status
val changedOn = logo?.brandInfo?.changedOn
val successor = logo?.brandInfo?.successor?.let { IdnFinLogos.get(it) }
```

## Categories

629 logos across 25 categories.

| Category slug | Display name | Count | What's in it |
|---|---|---:|---|
| `bank-logo` | Bank Logo | 167 | Commercial, syariah, BPD, and digital banks (BCA, Mandiri, BRI, BNI, Jago, Seabank, etc.) |
| `card-payment` | Card Payment | 37 | Visa, Mastercard, JCB, UnionPay, AmEx, Discover, and co-branded card schemes |
| `logistic` | Logistic | 33 | Courier and last-mile delivery (JNE, J&T, SiCepat, Ninja Xpress, Anteraja, etc.) |
| `insurance` | Insurance | 52 | Life, general, and social insurers (AIA, Allianz, Prudential, Manulife, BPJS, etc.) |
| `e-wallet` | E-Wallet | 30 | GoPay, OVO, DANA, ShopeePay, LinkAja, and friends |
| `financing` | Financing | 30 | Multifinance, paylater, and consumer credit (Adira, FIF, BFI, Akulaku, Kredivo, etc.) |
| `entertainment` | Entertainment | 26 | Streaming and content services (Netflix, Disney+, Spotify, Vidio, etc.) |
| `supermarket` | Supermarket | 26 | Modern retail (Indomaret, Alfamart, Hypermart, Super Indo, AEON, etc.) |
| `miscellaneous` | Miscellaneous | 21 | Cross-category brand marks that don't fit a single bucket |
| `mobile-telco` | Mobile Telco | 20 | Telkomsel, Indosat, XL, Smartfren, by.U, and other operators |
| `bank-app` | Bank App | 18 | Mobile banking app marks distinct from the parent bank logo (Livin', BYOND, blu, etc.) |
| `isp` | ISP | 16 | Fixed-line broadband (IndiHome, Biznet, MyRepublic, Iconnet, etc.) |
| `regulatory` | Regulatory | 17 | OJK, BI, LPS, and other financial regulators |
| `game` | Game | 15 | Game publishers and storefronts commonly topped up via Indonesian channels |
| `remittance` | Remittance | 14 | Cross-border money movement (Western Union, PayPal, SWIFT, Topremit, etc.) |
| `switching` | Switching | 13 | Domestic switching networks (PRIMA, ALTO, ATM Bersama, QRIS, etc.) |
| `e-commerce` | E-Commerce | 12 | Tokopedia, Shopee, Bukalapak, Lazada, Blibli, TikTok Shop, etc. |
| `transportation` | Transportation | 12 | Ride-hailing and transit ticketing (Gojek, Grab, KAI, MRT Jakarta, etc.) |
| `payment-gateway` | Payment Gateway | 21 | DOKU, Midtrans, Xendit, iPaymu, 2C2P, etc. |
| `qr-payment` | QR Payment | 15 | QR payment standards including Indonesia's QRIS plus regional rails (DuitNow QR, SGQR, VietQR, Thai QR, KHQR, etc.) |
| `prepaid-card` | Prepaid Card | 9 | Closed-loop transit and toll cards (Flazz, e-Money, Brizzi, TapCash, etc.) |
| `direct-debit` | Direct Debit | 6 | Account-linked debit channels (BCA KlikPay, BCA OneKlik, BRI Direct Debit, Jenius Pay, etc.) |
| `donation` | Donation | 7 | Zakat, infaq, and charity platforms (Dompet Dhuafa, Kitabisa, Rumah Zakat, etc.) |
| `utilities` | Utilities | 7 | PLN, PDAM, PGN, and other public utility brands |
| `government` | Government | 5 | State agencies and government services (Bea Cukai, DJP Online, Kemenkeu, Korlantas Polri) |

Use `IdnFinLogos.categories` to get the list at runtime, or `IdnFinLogos.byCategory("<slug>")` to filter.

## Design source (Figma)

The original artwork lives in three Figma community files. They're the canonical place to **browse, preview, and duplicate** the logos for design work. This Android library is the **code distribution** of the same set — use Figma when designing, use this package when shipping.

| Library | Figma community file |
|---|---|
| **Bank Logo Library — Indonesia** | https://www.figma.com/community/file/1246763677986037137/bank-logo-library-indonesia-in-svg-format |
| **Payment Channel Logo Library — Indonesia** | https://www.figma.com/community/file/1263416469504652135/payment-channel-logo-library-indonesia-in-svg-format |
| **Bill Payment Logo Library — Indonesia** | https://www.figma.com/community/file/1325472637345495839/bill-payment-logo-library-indonesia-in-svg-format |

Spot a discrepancy between a logo here and the corresponding Figma file? Please [open an issue](https://github.com/hafidznoor/idn-finlogos/issues) — the goal is to keep both in sync.

## Privacy

**This library contains no telemetry.** It ships SVG assets and a generated
Kotlin catalog — no network calls, no analytics, no identifiers. Rendering a
logo sends nothing, anywhere.

The `idn-finlogos` **CLI**, which is distributed only via npm and is not part of
this artifact, does collect anonymous usage stats (unmatched search terms, to
decide which logos to add next). It has no bearing on Android consumers. Details:
[PRIVACY.md](https://github.com/hafidznoor/idn-finlogos/blob/main/PRIVACY.md).

Per-logo popularity is measured from [jsDelivr's public CDN statistics](https://data.jsdelivr.com/v1/stats/packages/npm/idn-finlogos),
never from code running in your app.

## License

- Library code: MIT
- Logo SVGs: CC BY-NC 4.0

Commercial use of the SVG assets requires permission from the trademark holder of each respective logo. See [NOTICE](https://github.com/hafidznoor/idn-finlogos/blob/main/NOTICE).
