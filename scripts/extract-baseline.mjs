import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const htmlPath = path.join(ROOT, 'index.html');
const outPath = path.join(ROOT, 'docs', 'content-baseline.json');

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  mdash: '\u2014',
  ndash: '\u2013',
  middot: '\u00B7',
  eacute: '\u00E9',
  reg: '\u00AE',
  copy: '\u00A9',
  uarr: '\u2191',
  darr: '\u2193',
};

function decodeEntities(str) {
  return str
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&([a-zA-Z]+);/g, (m, name) => NAMED_ENTITIES[name] ?? m);
}

function stripTags(html) {
  return decodeEntities(html.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractSection(html, id) {
  const re = new RegExp(`<section[^>]*id="${id}"[^>]*>([\\s\\S]*?)<\\/section>`, 'i');
  const m = html.match(re);
  return m ? m[1] : '';
}

function matchAll(str, re) {
  return [...str.matchAll(re)];
}

export function extractBaseline(html) {
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);

  const heroHtml = extractSection(html, 'hero');
  const aboutHtml = extractSection(html, 'about');
  const workHtml = extractSection(html, 'work');
  const journeyHtml = extractSection(html, 'journey');
  const stackHtml = extractSection(html, 'stack');
  const achievementsHtml = extractSection(html, 'achievements');
  const contactHtml = extractSection(html, 'contact');
  const footerMatch = html.match(/<footer[^>]*>([\s\S]*?)<\/footer>/i);
  const footerHtml = footerMatch ? footerMatch[1] : '';

  // Hero
  const heroEyebrow = stripTags((heroHtml.match(/<p class="hero-eyebrow"[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || '');
  const heroTagline = stripTags((heroHtml.match(/<p class="hero-tagline"[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || '');
  const heroFeatureName = stripTags((heroHtml.match(/<span class="hero-feature-name"[^>]*>([\s\S]*?)<\/span>/i) || [])[1] || '');
  const heroFeatureTag = stripTags((heroHtml.match(/<span class="hero-feature-tag"[^>]*>([\s\S]*?)<\/span>/i) || [])[1] || '');
  const heroTitle = stripTags((heroHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || '');
  const heroStatus = stripTags((heroHtml.match(/<span class="hero-status"[^>]*>([\s\S]*?)<\/span>/i) || [])[1] || '');
  const tickerMatches = matchAll(heroHtml, /<div class="ticker-track"[^>]*>([\s\S]*?)<\/div>/gi);
  const tickerWords = tickerMatches.length
    ? matchAll(tickerMatches[0][1], /<span[^>]*>([\s\S]*?)<\/span>/gi)
        .map(m => stripTags(m[1]))
        .filter(t => t && t !== '\u2726')
    : [];

  // About
  const aboutLead = stripTags((aboutHtml.match(/<p class="about-lead"[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || '');
  const aboutStats = matchAll(aboutHtml, /<div class="stat-item"[^>]*data-count="([^"]*)"(?:\s+data-suffix="([^"]*)")?[^>]*>[\s\S]*?<span class="stat-number"[^>]*>([\s\S]*?)<\/span>[\s\S]*?<span class="stat-label"[^>]*>([\s\S]*?)<\/span>/gi)
    .map(m => ({
      count: Number(m[1]),
      suffix: m[2] || '',
      display: stripTags(m[3]),
      label: stripTags(m[4]),
    }));

  // Work (8 projects)
  const projects = matchAll(workHtml, /<article class="work-card"[^>]*data-project="([^"]*)"[^>]*>([\s\S]*?)<\/article>/gi)
    .map(m => {
      const slug = m[1];
      const block = m[2];
      const title = stripTags((block.match(/<h3 class="work-card-title"[^>]*>([\s\S]*?)<\/h3>/i) || [])[1] || '');
      const subtitle = stripTags((block.match(/<p class="work-card-subtitle"[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || '');
      const desc = stripTags((block.match(/<p class="work-card-desc"[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || '');
      const tagsBlock = (block.match(/<div class="work-card-tags"[^>]*>([\s\S]*?)<\/div>/i) || [])[1] || '';
      const tags = matchAll(tagsBlock, /<span[^>]*>([\s\S]*?)<\/span>/gi).map(t => stripTags(t[1]));
      const link = (block.match(/<a[^>]*href="([^"]*)"[^>]*class="work-card-link"[^>]*>|<a[^>]*class="work-card-link"[^>]*href="([^"]*)"/i) || []).slice(1).find(Boolean) || '';
      return { slug, title, subtitle, desc, tags, link };
    });

  // Journey
  const journeyEntries = matchAll(journeyHtml, /<div class="timeline-content"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi)
    .map(m => stripTags(m[1]));

  // Stack: 4 skill groups + 5 certifications
  const skillGroups = matchAll(stackHtml, /<div class="stack-group"[^>]*>([\s\S]*?<div class="stack-chips"[^>]*>[\s\S]*?<\/div>)\s*<\/div>/gi)
    .map(m => {
      const block = m[1];
      const name = stripTags((block.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i) || [])[1] || '');
      const chipsBlock = (block.match(/<div class="stack-chips"[^>]*>([\s\S]*?)<\/div>/i) || [])[1] || '';
      const chips = matchAll(chipsBlock, /<span[^>]*>([\s\S]*?)<\/span>/gi).map(c => stripTags(c[1]));
      return { name, chips };
    });
  const totalSkillChips = skillGroups.reduce((acc, g) => acc + g.chips.length, 0);

  const certifications = matchAll(stackHtml, /<a[^>]*href="([^"]*)"[^>]*class="cert-link"[^>]*>([\s\S]*?)<\/a>/gi)
    .map(m => ({
      href: m[1],
      text: stripTags(m[2]),
    }));

  // Achievements
  const bigStats = matchAll(achievementsHtml, /<div class="big-stat"[^>]*data-count="([^"]*)"(?:\s+data-suffix="([^"]*)")?[^>]*>[\s\S]*?<span class="big-stat-number"[^>]*>([\s\S]*?)<\/span>[\s\S]*?<span class="big-stat-label"[^>]*>([\s\S]*?)<\/span>/gi)
    .map(m => ({
      count: Number(m[1]),
      suffix: m[2] || '',
      display: stripTags(m[3]),
      label: stripTags(m[4]),
    }));

  const cpCards = matchAll(achievementsHtml, /<div class="cp-card"[^>]*>([\s\S]*?)<\/div>/gi)
    .map(m => stripTags(m[1]));
  const codolioHref = (achievementsHtml.match(/<a class="cp-source"[^>]*href="([^"]*)"/i) || [])[1] || '';
  const highlights = matchAll(achievementsHtml, /<div class="achievement-list"[^>]*>[\s\S]*?<ul>([\s\S]*?)<\/ul>/gi)
    .flatMap(m => matchAll(m[1], /<li[^>]*>([\s\S]*?)<\/li>/gi).map(li => stripTags(li[1])));

  // Contact
  const contactEmail = (contactHtml.match(/data-email="([^"]*)"/i) || [])[1] || '';
  const contactSocials = matchAll(contactHtml, /<div class="contact-socials"[^>]*>([\s\S]*?)<\/div>/gi)
    .flatMap(m => matchAll(m[1], /<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi).map(a => ({
      href: a[1],
      label: stripTags(a[2]),
    })));

  // Footer
  const footerCopy = stripTags((footerHtml.match(/<div class="footer-bottom"[^>]*>([\s\S]*?)<\/div>/i) || [])[1] || '');

  return {
    title: titleMatch ? decodeEntities(titleMatch[1]).trim() : '',
    description: descMatch ? decodeEntities(descMatch[1]).trim() : '',
    hero: {
      eyebrow: heroEyebrow,
      tagline: heroTagline,
      featureName: heroFeatureName,
      featureTag: heroFeatureTag,
      title: heroTitle,
      status: heroStatus,
      tickerWords,
    },
    about: {
      lead: aboutLead,
      stats: aboutStats,
    },
    work: {
      count: projects.length,
      projects,
    },
    journey: {
      entriesCount: journeyEntries.length,
      entries: journeyEntries,
    },
    stack: {
      groupCount: skillGroups.length,
      totalSkillChips,
      skillGroups,
      certificationsCount: certifications.length,
      certifications,
    },
    achievements: {
      bigStats,
      cpCards,
      codolioHref,
      highlights,
    },
    contact: {
      email: contactEmail,
      socials: contactSocials,
    },
    footer: {
      copyright: footerCopy,
    },
  };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('extract-baseline.mjs')) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const baseline = extractBaseline(html);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(baseline, null, 2) + '\n', 'utf8');
  console.log(`Wrote baseline to ${path.relative(ROOT, outPath)}`);
  console.log(`Projects: ${baseline.work.count}, Skill chips: ${baseline.stack.totalSkillChips}, Certs: ${baseline.stack.certificationsCount}, Highlights: ${baseline.achievements.highlights.length}`);
}
