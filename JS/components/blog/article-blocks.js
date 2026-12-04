import { escapar } from '../../core/util.js';

const RESERVED_IDS = ['header', 'footer', 'contenido', 'article', 'article-cta', 'article-related'];

function slugify(text) {
    return text
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'section';
}

function isSafeUrl(url) {
    return /^(https?:|mailto:|tel:)/i.test(url) || !/^[a-z][a-z0-9+.-]*:/i.test(url);
}

function link(label, url) {
    if (!isSafeUrl(url)) return label;
    const external = /^https?:/i.test(url);
    return `<a href="${url}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
}

function inline(text) {
    return escapar(text)
        .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (match, label, url) => link(label, url))
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/(\d) (°[CF])/g, '$1&nbsp;$2');
}

function renderList(block) {
    const tag = block.ordered ? 'ol' : 'ul';
    const items = (block.items ?? []).map((item) => `<li>${inline(item)}</li>`).join('');
    return `<${tag}>${items}</${tag}>`;
}

function renderTable(block) {
    const label = escapar(block.caption || 'Tabla');
    const names = Array.isArray(block.headers) ? block.headers : [];
    const headers = names.map((name) => `<th scope="col" role="columnheader">${escapar(name)}</th>`).join('');
    const rows = (block.rows ?? [])
        .map((row) => {
            const [first = '', ...cells] = Array.isArray(row) ? row : [];
            const body = cells
                .map((cell, index) => {
                    const name = names[index + 1];
                    return `<td role="cell"${name ? ` data-label="${escapar(name)}"` : ''}>${escapar(cell)}</td>`;
                })
                .join('');
            return `<tr role="row"><th scope="row" role="rowheader">${escapar(first)}</th>${body}</tr>`;
        })
        .join('');

    return `
        <div class="article-table">
            <table role="table">
                <caption class="visually-hidden">${label}</caption>
                <thead role="rowgroup"><tr role="row">${headers}</tr></thead>
                <tbody role="rowgroup">${rows}</tbody>
            </table>
        </div>
    `;
}

function renderCallout(block) {
    return `
        <div class="article-callout">
            ${block.title ? `<p class="article-callout-title">${escapar(block.title)}</p>` : ''}
            <p>${inline(block.text)}</p>
        </div>
    `;
}

function renderNote(block) {
    const label = block.label ? `<strong>${escapar(block.label)}</strong> ` : '';
    return `<p class="article-note">${label}${inline(block.text)}</p>`;
}

function renderQuote(block) {
    const author = block.author ? `<figcaption>${escapar(block.author)}</figcaption>` : '';
    return `<figure class="article-quote"><blockquote><p>${inline(block.text)}</p></blockquote>${author}</figure>`;
}

function renderImage(block) {
    if (!block.src) return '';
    const size = block.width && block.height ? ` width="${Number(block.width)}" height="${Number(block.height)}"` : '';
    const caption = block.caption ? `<figcaption>${inline(block.caption)}</figcaption>` : '';
    return `<figure><img src="${escapar(block.src)}" alt="${escapar(block.alt ?? '')}"${size} loading="lazy" decoding="async">${caption}</figure>`;
}

const RENDERERS = {
    heading: (block) => `<h2 id="${escapar(block.id)}">${escapar(block.text)}</h2>`,
    subheading: (block) => `<h3>${escapar(block.text)}</h3>`,
    paragraph: (block) => `<p>${inline(block.text)}</p>`,
    list: renderList,
    table: renderTable,
    callout: renderCallout,
    note: renderNote,
    quote: renderQuote,
    image: renderImage
};

export function prepareBlocks(blocks) {
    const used = new Map(RESERVED_IDS.map((id) => [id, 1]));

    return (Array.isArray(blocks) ? blocks : [])
        .filter((block) => block && Object.hasOwn(RENDERERS, block.type))
        .map((block) => {
            if (block.type !== 'heading') return block;
            const base = slugify(String(block.text ?? ''));
            const count = (used.get(base) ?? 0) + 1;
            used.set(base, count);
            return { ...block, id: count === 1 ? base : `${base}-${count}` };
        });
}

export function renderBlocks(blocks) {
    return blocks.map((block) => RENDERERS[block.type](block)).join('');
}