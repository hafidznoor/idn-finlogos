/// Metadata for a single logo bundled in the idn_finlogos package.
///
/// The raw SVG file ships as a Flutter asset under
/// `packages/idn_finlogos/assets/idn-finlogos/<slug>.svg`. Render it with
/// `flutter_svg`:
///
/// ```dart
/// import 'package:flutter_svg/flutter_svg.dart';
/// SvgPicture.asset(logo.assetPath);
/// ```
class LogoMeta {
  final String slug;
  final String name;
  final String category;
  final List<String> aliases;
  final List<String> tags;

  /// Recorded history, or null when the catalogue has no brand information.
  final BrandInfo? brandInfo;

  const LogoMeta({
    required this.slug,
    required this.name,
    required this.category,
    required this.aliases,
    required this.tags,
    this.brandInfo,
  });

  /// Asset path resolvable by Flutter's asset bundle (and `flutter_svg`).
  String get assetPath => 'packages/idn_finlogos/assets/idn-finlogos/$slug.svg';

  @override
  bool operator ==(Object other) =>
      other is LogoMeta && other.slug == slug;

  @override
  int get hashCode => slug.hashCode;

  @override
  String toString() => 'LogoMeta(slug: $slug, category: $category)';
}

/// Optional brand metadata from the catalogue. Dates use YYYY-MM-DD.
class BrandInfo {
  final String? brandId;

  /// One of current, replaced, merged or discontinued when known.
  final String? status;
  final String? event;
  final String? changedOn;

  /// Canonical slug of the previous logo.
  final String? predecessor;

  /// Canonical slug of the next logo. The original asset path stays valid.
  final String? successor;
  final String? source;
  final String? verifiedOn;
  final String? firstRelease;
  final String? previousName;
  final String? previousSlug;

  const BrandInfo({
    this.brandId,
    this.status,
    this.event,
    this.changedOn,
    this.predecessor,
    this.successor,
    this.source,
    this.verifiedOn,
    this.firstRelease,
    this.previousName,
    this.previousSlug,
  });
}
