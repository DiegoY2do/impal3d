const TONE_COUNT = 8;
const MAX_STACK = 8;
const LIMITS = { name: 60, role: 80, bio: 420, tag: 28, alt: 140 };
const GITHUB_USER = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

const clean = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

const withScheme = (value) => {
    const text = String(value ?? '').trim();
    return /^(?:[a-z\d-]+\.)+[a-z]{2,}(?:[/?#]|$)/i.test(text) ? `https://${text}` : text;
};

function webUrl(value) {
    try {
        const url = new URL(String(value ?? '').trim());
        return ['http:', 'https:'].includes(url.protocol) ? url : null;
    } catch {
        return null;
    }
}

function imagePath(value) {
    const path = String(value ?? '').trim();
    if (!path) return '';
    if (/^[a-z][a-z\d+.-]*:/i.test(path)) return webUrl(path)?.href ?? '';
    return /^[\w\-./%~+@]+$/.test(path) ? path : '';
}

function githubLink(value) {
    const raw = String(value ?? '').trim().replace(/^@/, '');
    if (GITHUB_USER.test(raw)) return { url: `https://github.com/${raw}`, handle: raw };

    const url = webUrl(withScheme(raw));
    if (!url || !/^(www\.)?github\.com$/i.test(url.hostname)) return null;

    const user = url.pathname.split('/').filter(Boolean)[0] ?? '';
    return GITHUB_USER.test(user) ? { url: `https://github.com/${user}`, handle: user } : null;
}

function hostLink(hostPattern) {
    return (value) => {
        const url = webUrl(withScheme(value));
        if (!url || (hostPattern && !hostPattern.test(url.hostname))) return null;
        return { url: url.href, handle: url.hostname.replace(/^www\./, '') };
    };
}

const LINK_KINDS = [
    { key: 'github', label: 'GitHub', action: 'Ver GitHub', icon: 'bi-github', parse: githubLink },
    { key: 'linkedin', label: 'LinkedIn', action: 'Ver LinkedIn', icon: 'bi-linkedin', parse: hostLink(/(^|\.)linkedin\.com$/i) },
    { key: 'website', label: 'Portafolio', action: 'Ver portafolio', icon: 'bi-globe2', parse: hostLink(null) }
];

function readLinks(links) {
    return LINK_KINDS.flatMap(({ parse, ...kind }) => {
        const parsed = parse(links?.[kind.key]);
        return parsed ? [{ ...kind, ...parsed }] : [];
    });
}

function initials(name) {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => Array.from(word)[0])
        .join('')
        .toUpperCase();
}

function readTone(value, index) {
    return Number.isInteger(value) && value >= 1 && value <= TONE_COUNT ? value : (index % 2) + 1;
}

export function normalizeDevelopers(raw) {
    const people = (Array.isArray(raw) ? raw : []).filter((item) => item && typeof item === 'object' && clean(item.name, LIMITS.name));
    const total = people.length;

    return people.map((item, index) => {
        const name = clean(item.name, LIMITS.name);

        return {
            index,
            total,
            number: String(index + 1).padStart(2, '0'),
            name,
            role: clean(item.role, LIMITS.role),
            bio: clean(item.bio, LIMITS.bio),
            image: imagePath(item.image),
            imageAlt: clean(item.imageAlt, LIMITS.alt) || `Figura coleccionable de ${name}`,
            initials: initials(name),
            tone: readTone(item.tone, index),
            stack: (Array.isArray(item.stack) ? item.stack : []).map((tag) => clean(tag, LIMITS.tag)).filter(Boolean).slice(0, MAX_STACK),
            links: readLinks(item.links)
        };
    });
}