package com.hafidznoor.idnfinlogos

/**
 * Metadata for a single logo bundled in the library.
 *
 * The raw SVG file is shipped as an Android asset. Open it with:
 *   `context.assets.open(logo.assetPath)`
 * Or load it directly into an image view via Coil 2's SVG decoder:
 *   `AsyncImage(model = "file:///android_asset/${logo.assetPath}", imageLoader = svgLoader, ...)`
 */
public data class LogoMeta(
    val slug: String,
    val name: String,
    val category: String,
    val aliases: List<String>,
    val tags: List<String>,
    val assetPath: String,
) {
    /** Optional catalogue history for this slug. Keep it outside the constructor
     * so existing Kotlin binaries can still call copy and copy$default.
     */
    public val brandInfo: BrandInfo?
        get() = Catalog.BRAND_INFO[slug]
}

/** Brand metadata supplied by the catalogue. Dates use YYYY-MM-DD. */
public data class BrandInfo(
    val brandId: String? = null,
    /** One of current, replaced, merged or discontinued when known. */
    val status: String? = null,
    val event: String? = null,
    val changedOn: String? = null,
    /** Canonical slug of the previous logo. */
    val predecessor: String? = null,
    /** Canonical slug of the next logo. This does not redirect asset lookups. */
    val successor: String? = null,
    val source: String? = null,
    val verifiedOn: String? = null,
    val firstRelease: String? = null,
    val previousName: String? = null,
    val previousSlug: String? = null,
)
