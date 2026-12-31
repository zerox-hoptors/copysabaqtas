// Finishes the Android project that «npx cap add android» makes: links of the site open in the app, and every build is signed with the same key.
import fs from 'node:fs';
import config from '../android/app/src/main/assets/capacitor.config.json' with { type: 'json' };

const host = new URL(config.server.url).host, main = 'android/app/src/main/', build = Number(process.env.APP_BUILD) || 1;
const edit = (file, pairs) => { let s = fs.readFileSync(file, 'utf8'); for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw Error(`${file}: «${a}» must be there once`); s = s.replace(a, () => b) } fs.writeFileSync(file, s) };

// Only the opening pages belong to the app. Addresses of the API and /index.html stay in the browser, or a sign-in with Google would lose its way back.
edit(main + 'AndroidManifest.xml', [
  ['        </activity>', `            <intent-filter android:autoVerify="true">
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="https" />
                <data android:host="${host}" />
                <data android:path="" />
                <data android:path="/" />
                <data android:path="/ru/" />
            </intent-filter>
        </activity>
        <meta-data android:name="asset_statements" android:resource="@string/asset_statements" />`],
]);
edit(main + 'res/values/strings.xml', [['</resources>', `    <string name="asset_statements" translatable="false">[{\\"include\\": \\"https://${host}/.well-known/assetlinks.json\\"}]</string>\n</resources>`]]);
// The site reads the number of the app from here and tells when a newer one is out.
fs.writeFileSync(main + 'assets/capacitor.config.json', JSON.stringify({ ...config, android: { ...config.android, appendUserAgent: `SabaqTimeApp/${build}` } }, null, 2));
fs.writeFileSync(main + 'java/kz/sabaqtime/app/MainActivity.java', `package kz.sabaqtime.app;

import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    /** Runs at the start and each time a link of the site brings a person here. */
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        Uri link = intent == null ? null : intent.getData();
        if (bridge == null || link == null || !"https".equals(link.getScheme()) || !"${host}".equals(link.getHost())) return;
        intent.setData(null);
        // The bare address only brings the app forward: the page that is open, perhaps with a code half typed, stays.
        if (link.getFragment() == null && bridge.getWebView().getUrl() != null) return;
        bridge.getWebView().loadUrl(link.toString());
    }
}
`);
edit('android/app/build.gradle', [
  ['versionCode 1', `versionCode ${build}`], ['versionName "1.0"', `versionName "${build}.0"`],
  ['    buildTypes {\n        release {', `    signingConfigs {
        release {
            storeFile file(System.getenv("APP_KEY_FILE"))
            storePassword System.getenv("APP_KEY_PASSWORD")
            keyAlias "sabaq-time"
            keyPassword System.getenv("APP_KEY_PASSWORD")
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release`],
]);
