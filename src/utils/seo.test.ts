import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ROUTE_SEO_CATALOG,
  SITE_ORIGIN,
  getCanonicalUrl,
  resolveRouteSeo,
} from './seo';

const ROOT_DIR = path.resolve(process.cwd());

test('ROUTE_SEO_CATALOG entries have unique titles, descriptions, canonicals, and no em-dashes in titles', () => {
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  const paths = new Set<string>();

  for (const entry of ROUTE_SEO_CATALOG) {
    assert.ok(entry.path.startsWith('/'), `Path must start with /: ${entry.path}`);
    assert.ok(!paths.has(entry.path), `Duplicate route path: ${entry.path}`);
    paths.add(entry.path);

    assert.ok(entry.title.length >= 25, `Title too short for ${entry.path}`);
    assert.ok(!entry.title.includes('—'), `Use hyphen instead of em-dash in title for ${entry.path}`);
    assert.ok(!titles.has(entry.title), `Duplicate title: ${entry.title}`);
    titles.add(entry.title);

    assert.ok(entry.description.length >= 90, `Description too short for ${entry.path}`);
    assert.ok(!descriptions.has(entry.description), `Duplicate description for ${entry.path}`);
    descriptions.add(entry.description);

    const canonical = getCanonicalUrl(entry.path);
    assert.ok(canonical.startsWith(SITE_ORIGIN), `Canonical must start with ${SITE_ORIGIN}`);
  }
});

test('resolveRouteSeo maps alias routes to canonical SEO entries', () => {
  assert.equal(resolveRouteSeo('/draw').path, '/du-an/bwan-draw');
  assert.equal(resolveRouteSeo('/bwan-draw').path, '/du-an/bwan-draw');
  assert.equal(resolveRouteSeo('/virtual-lab').path, '/lab-ao');
  assert.equal(resolveRouteSeo('/3d-molecular-studio').path, '/du-an/3d-molecular-studio');
  assert.equal(resolveRouteSeo('/quyen-gop').path, '/donate');
  assert.equal(resolveRouteSeo('/bxh').path, '/leaderboard');
  assert.equal(resolveRouteSeo('/lab-ao/').path, '/lab-ao');
});

test('vercel.json rewrites cover every non-root static SEO page before catch-all rewrite', () => {
  const vercelConfig = JSON.parse(
    fs.readFileSync(path.join(ROOT_DIR, 'vercel.json'), 'utf8')
  ) as { rewrites: { source: string; destination: string }[] };

  const catchAllIdx = vercelConfig.rewrites.findIndex(
    (r) => r.destination === '/index.html'
  );
  assert.ok(catchAllIdx > 0, 'Catch-all rewrite should come after explicit SEO rewrites');

  for (const entry of ROUTE_SEO_CATALOG) {
    if (entry.path === '/') continue;
    assert.ok(entry.seoFile, `Missing seoFile for ${entry.path}`);
    const idx = vercelConfig.rewrites.findIndex(
      (r) => r.source === entry.path && r.destination === `/_seo/${entry.seoFile}`
    );
    assert.ok(
      idx >= 0 && idx < catchAllIdx,
      `vercel.json missing rewrite for ${entry.path} -> /_seo/${entry.seoFile} before catch-all`
    );
  }
});

test('built static SEO HTML files and sitemap.xml contain valid metadata, JSON-LD, and crawlable content', () => {
  const distDir = path.join(ROOT_DIR, 'dist');
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    return;
  }

  const sitemap = fs.readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8');

  for (const entry of ROUTE_SEO_CATALOG) {
    const htmlPath =
      entry.path === '/'
        ? path.join(distDir, 'index.html')
        : path.join(distDir, '_seo', entry.seoFile!);

    assert.ok(fs.existsSync(htmlPath), `Missing built SEO HTML: ${htmlPath}`);
    const html = fs.readFileSync(htmlPath, 'utf8');
    const canonical = getCanonicalUrl(entry.path);

    assert.ok(
      html.includes(`<link rel="canonical" href="${canonical}" />`),
      `Wrong canonical in ${htmlPath}`
    );
    const escapedTitle = entry.title
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    assert.ok(
      html.includes(`<title>${escapedTitle}</title>`),
      `Wrong title in ${htmlPath}`
    );
    assert.ok(
      html.includes('data-bwan-seo-shell="1"'),
      `Missing prerendered crawlable content in ${htmlPath}`
    );
    assert.ok(
      sitemap.includes(`<loc>${canonical}</loc>`),
      `Missing URL in sitemap.xml: ${canonical}`
    );

    const ldMatch = html.match(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/
    );
    assert.ok(ldMatch, `Missing JSON-LD in ${htmlPath}`);
    const parsed = JSON.parse(ldMatch[1]) as { '@graph': { '@type': string }[] };
    assert.ok(Array.isArray(parsed['@graph']) && parsed['@graph'].length >= 3);
  }
});
