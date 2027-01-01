/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "terms.html",
    "revision": "c75a1fe73e7c4fe90b5e4d6dfe2523dd"
  }, {
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "766ff2c4d895447c43902b9f381cd747"
  }, {
    "url": "pwa-512x512.png",
    "revision": "9a0f57a89380a3e9d1b58a241ac2d9cf"
  }, {
    "url": "pwa-192x192.png",
    "revision": "fed97342f31728e9c139c5e45d83ee51"
  }, {
    "url": "privacy-policy.html",
    "revision": "80b84a85470ac5734254f9fa6bd7852f"
  }, {
    "url": "play-store-icon-512x512.png",
    "revision": "987685fe11f122cd14754de9d697f927"
  }, {
    "url": "index.html",
    "revision": "04f1e213046ddd6170417602e5979d71"
  }, {
    "url": "favicon.ico",
    "revision": "1da2d905228c0a7bef11756cef8ece1d"
  }, {
    "url": "delete-account.html",
    "revision": "31e9519e7d7e79e5586f1320f997f94f"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "f4bd0643c61def4e77ec42c90b3ce7b9"
  }, {
    "url": "404.html",
    "revision": "9c58e56dff9dea6e5656a301e105ceac"
  }, {
    "url": "assets/index-D3u7VXi9.css",
    "revision": null
  }, {
    "url": "assets/index-B1OplB6X.js",
    "revision": null
  }, {
    "url": "assets/aistudio/image_ff5a843d.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_e7a95fc5.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_4dd4dad4.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_06be6871.png",
    "revision": null
  }, {
    "url": "assets/aistudio/file_000000002f0481f58c4b74168f9528ee_d3d1ad30.png",
    "revision": null
  }, {
    "url": "assets/aistudio/KISAKYE_MARKET___Your_Marketplace__Your_Opportunity_7496efb0.html",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "f4bd0643c61def4e77ec42c90b3ce7b9"
  }, {
    "url": "favicon.ico",
    "revision": "1da2d905228c0a7bef11756cef8ece1d"
  }, {
    "url": "play-store-icon-512x512.png",
    "revision": "987685fe11f122cd14754de9d697f927"
  }, {
    "url": "pwa-192x192.png",
    "revision": "fed97342f31728e9c139c5e45d83ee51"
  }, {
    "url": "pwa-512x512.png",
    "revision": "9a0f57a89380a3e9d1b58a241ac2d9cf"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "766ff2c4d895447c43902b9f381cd747"
  }, {
    "url": "manifest.webmanifest",
    "revision": "6a625905dd17f369ff709d53a4beea25"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("/index.html"), {
    denylist: [/^\/api\//, /^\/\.well-known\//, /^\/privacy-policy(\.html)?$/, /^\/delete-account(\.html)?$/, /^\/terms(\.html)?$/, /^\/404(\.html)?$/, /^\/robots\.txt$/, /^\/sitemap\.xml$/]
  }));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
