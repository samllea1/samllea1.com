const feed = document.querySelector("#posts");
const statusLine = document.querySelector("[role=status]");
const more = document.querySelector("#more");
const invite = document.querySelector("footer a").href;
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
let cursor = "";

function add(parent, tag, className = "", text = "") {
    const item = document.createElement(tag);
    item.className = className;
    item.textContent = text;
    parent.append(item);
    return item;
}

function link(parent, url, label) {
    if (!/^https?:\/\//i.test(url)) return add(parent, "span", "", label);
    const anchor = add(parent, "a", "", label);
    anchor.href = url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    return anchor;
}

function image(parent, url, alt, style) {
    if (!/^https:\/\//i.test(url)) return;
    const img = add(parent, "img", style);
    img.loading = "lazy";
    img.alt = alt;
    img.referrerPolicy = "no-referrer";
    img.src = url;
}

function format(parent, value) {
    const tokens = /(\x60\x60\x60[\s\S]*?\x60\x60\x60|\x60[^\x60\n]+\x60|\*\*[^*]+\*\*|\*[^*\n]+\*|__[^_]+__|~~[^~]+~~|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>]+|<a?:\w+:\d+>)/g;
    value.split(tokens).forEach((part, i) => {
        if (!(i%2)) return parent.append(part);
        if (part.startsWith("http")) return link(parent, part, part);
        if (part.startsWith("[")) return link(parent, part.slice(part.indexOf("](")+2,-1), part.slice(1,part.indexOf("](")));
        if (part.startsWith("<")) {
            const [type, name, id] = part.slice(1,-1).split(":");
            return image(parent, "https://cdn.discordapp.com/emojis/"+id+(type ? ".gif" : ".png"), ":"+name+":", "emoji");
        }
        const mark = part.match(/^(\x60{3}|\x60|\*{1,2}|__|~~)/)[0];
        const tag = { "**": "strong", "*": "em", "__": "u", "~~": "s", "\x60": "code", "\x60\x60\x60": "pre" }[mark];
        add(parent, tag, "", part.slice(mark.length,-mark.length));
    });
}

function media(parent, url, type, label) {
    if (!/^https:\/\//i.test(url)) return;
    if (type === "image") return image(link(parent, url, ""), url, label, "media");
    if (type !== "video" && type !== "audio") return link(parent, url, label);
    const player = add(parent, type, "media");
    player.controls = true;
    player.preload = "metadata";
    player.src = url;
}

function gifSource(data) {
    const animation = data.video?.proxy_url || data.video?.url;
    return data.type === "gifv" && /^https:\/\//i.test(animation) ? animation : "";
}

function embed(parent, data) {
    const animation = gifSource(data);
    if (animation) {
        const gif = add(parent, "video", "media");
        gif.muted = true;
        gif.loop = true;
        gif.playsInline = true;
        gif.autoplay = !matchMedia("(prefers-reduced-motion: reduce)").matches;
        gif.controls = !gif.autoplay;
        gif.setAttribute("aria-label", data.title || "Animated GIF");
        gif.onerror = () => gif.replaceWith(link(parent, data.url, "Open GIF"));
        gif.src = animation;
        if (gif.autoplay) gif.play().catch(() => gif.controls = true);
        return;
    }
    const box = add(parent, "div", "embed");
    if (data.color != null) box.style.borderLeftColor = "#"+data.color.toString(16).padStart(6,"0");
    if (data.thumbnail) image(box, data.thumbnail.proxy_url || data.thumbnail.url, "", "thumbnail");
    if (data.author) link(add(box, "small"), data.author.url, data.author.name);
    if (data.title) link(add(box, "strong"), data.url, data.title);
    if (data.description) format(add(box, "div"), data.description);
    for (const field of data.fields || []) {
        format(add(box, "strong"), field.name);
        format(add(box, "div"), field.value);
    }
    if (data.video?.proxy_url) media(box, data.video.proxy_url, "video", data.title);
    else if (data.image) media(box, data.image.proxy_url || data.image.url, "image", data.title || "Embedded image");
    else if (!data.title && data.url) link(box, data.url, "Open preview");
    if (data.footer) add(box, "small", "", data.footer.text);
}

function render(post) {
    const article = add(feed, "article");
    image(article, post.avatar, "", "avatar");
    const body = add(article, "div", "body");
    const head = add(body, "div", "author");
    add(head, "strong", "", post.name);
    add(head, "time", "", dateFormat.format(new Date(post.timestamp))+(post.edited ? " (edited)" : "")).dateTime = post.timestamp;
    const menu = add(article, "details");
    const toggle = add(menu, "summary");
    toggle.title = "Discord";
    toggle.setAttribute("aria-label", "Discord links for this post");
    add(toggle, "img").src = "../assets/discord.svg";
    const actions = add(menu, "div");
    link(actions, post.link, "Open message");
    link(actions, invite, "Join server");
    const gifs = new Set(post.embeds.filter(gifSource).map(item => item.url));
    const caption = post.text.replace(/https?:\/\/[^\s<>]+/g, url => gifs.has(url) ? "" : url).trim();
    if (caption) format(add(body, "div", "message"), caption);
    for (const file of post.files) media(add(body, "div"), file.url, file.content_type?.split("/")[0], file.description || file.filename);
    for (const item of post.embeds) embed(body, item);
    if (!post.text && !post.files.length && !post.embeds.length) link(body, post.link, "View this post on Discord");
}

document.addEventListener("click", event => {
    for (const menu of feed.querySelectorAll("details[open]")) if (!menu.contains(event.target) || event.target.closest("a")) menu.open = false;
});
document.addEventListener("keydown", event => {
    if (event.key === "Escape") for (const menu of feed.querySelectorAll("details[open]")) menu.open = false;
});

const observer = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) loadPosts();
}, { rootMargin: "400px" });

async function loadPosts() {
    observer.disconnect();
    more.hidden = true;
    statusLine.textContent = "Loading posts…";
    try {
        const response = await fetch("https://samllea1-discord-blog.ssamllea2.workers.dev/messages"+cursor, { signal: AbortSignal.timeout(15000) });
        if (!response.ok) throw new Error();
        const { posts, next } = await response.json();
        posts.forEach(render);
        statusLine.textContent = feed.childElementCount ? "" : "No posts yet.";
        if (!next) return;
        cursor = "?before="+next;
        more.textContent = "Load older posts";
        more.hidden = false;
        observer.observe(more);
    } catch {
        statusLine.textContent = "Couldn’t load posts from Discord.";
        more.textContent = "Try again";
        more.hidden = false;
    }
}

more.onclick = loadPosts;
loadPosts();
