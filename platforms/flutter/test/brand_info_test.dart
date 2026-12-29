import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:idn_finlogos/idn_finlogos.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('v2 constructor and equality work with optional history', () {
    const legacy = LogoMeta(
      slug: 'sample-bank',
      name: 'Sample Bank',
      category: 'bank-logo',
      aliases: [],
      tags: [],
    );
    const merged = LogoMeta(
      slug: 'sample-bank',
      name: 'Sample Bank',
      category: 'bank-logo',
      aliases: [],
      tags: [],
      brandInfo: BrandInfo(status: 'merged', successor: 'sample-union'),
    );
    expect(legacy.brandInfo, isNull);
    expect(merged.brandInfo?.successor, 'sample-union');
    expect(merged, legacy);
    expect(merged.hashCode, legacy.hashCode);
    expect(merged.assetPath, legacy.assetPath);
  });

  test('a retired alias still selects the current bundled asset', () async {
    final logo = IdnFinLogos.get('bank-dki')!;
    expect(logo, IdnFinLogos.get('bank-jakarta'));
    expect(await rootBundle.loadString(logo.assetPath), contains('<svg'));
  });

  test('the catalogue keeps original assets and canonical successor links', () {
    for (final logo in IdnFinLogos.all) {
      final info = logo.brandInfo;
      if (info == null) continue;
      expect(logo.assetPath, endsWith('/${logo.slug}.svg'));
      if (info.status == 'replaced' || info.status == 'merged') {
        final successor = IdnFinLogos.get(info.successor!);
        expect(successor?.slug, info.successor);
        expect(successor, isNot(logo));
      }
    }
  });
}
