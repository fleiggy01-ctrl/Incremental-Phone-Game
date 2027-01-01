// Release guard shared by tools/build.mjs and tools/build-www.mjs.
//   RELEASE=1                  fail if the Android RevenueCat key is still a test_ key
//   RELEASE=1 PLATFORM=ios     fail unless the iOS RevenueCat key is a real appl_ key, the iOS AdMob
//                              rewarded unit is real, and Info.plist has the real AdMob iOS app id
// Without RELEASE=1 the problems are only printed as warnings.
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const grab = (src, name) => (src.match(new RegExp(`${name}\\s*=\\s*'([^']*)'`)) || [])[1] || '';

export function releaseGuard() {
  const shop = read('js/shop.js');
  const ios = process.env.PLATFORM === 'ios';
  const problems = [];
  if (ios) {
    const key = grab(shop, 'REVENUECAT_IOS_API_KEY');
    if (!/^appl_(?!.*REPLACE)[A-Za-z0-9]{16,}$/.test(key)) problems.push(`js/shop.js: REVENUECAT_IOS_API_KEY must be the RevenueCat App Store key (appl_...), it is "${key}".`);
    const unit = grab(shop, 'ADMOB_IOS_REWARDED_UNIT');
    if (!/^ca-app-pub-\d+\/\d+$/.test(unit)) problems.push(`js/shop.js: ADMOB_IOS_REWARDED_UNIT must be the AdMob iOS rewarded unit, it is "${unit}".`);
    const plist = read('ios/App/App/Info.plist');
    const appId = (plist.match(/<key>GADApplicationIdentifier<\/key>\s*<string>([^<]*)<\/string>/) || [])[1] || '';
    if (!/^ca-app-pub-\d+~\d+$/.test(appId)) problems.push(`ios/App/App/Info.plist: GADApplicationIdentifier must be the AdMob iOS app id (ca-app-pub-...~...), it is "${appId}". The AdMob SDK crashes at start-up with a placeholder.`);
  } else if (/REVENUECAT_API_KEY\s*=\s*'test_/.test(shop)) {
    problems.push('js/shop.js still has the RevenueCat TEST key (test_...). Purchases are not real. Put the goog_ key in before releasing.');
  }
  for (const p of problems) console.warn(`\n!!! WARNING: ${p} !!!`);
  if (problems.length) console.warn('');
  if (problems.length && process.env.RELEASE === '1') {
    console.error(`RELEASE=1${ios ? ' PLATFORM=ios' : ''}: refusing to build (${problems.length} problem${problems.length === 1 ? '' : 's'} above).`);
    process.exit(1);
  }
}
