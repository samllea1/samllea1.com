const channel = "1586665832547754066";
const server = "1586271003728941209";
const cdn = "https://cdn.discordapp.com";
const origin = "https://samllea1.com";
const headers = { "Access-Control-Allow-Origin": origin, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

function throttled(seconds) {
    return Response.json({ error: "Too many requests" }, { status: 429, headers: { ...headers, "Retry-After": String(seconds) } });
}

function post(message) {
    const { id, author, content, timestamp, edited_timestamp, attachments, embeds, mentions, sticker_items } = message;
    const index = Number(author.discriminator) ? Number(author.discriminator)%5 : Number((BigInt(author.id)>>22n)%6n);
    const ext = author.avatar?.startsWith("a_") ? "gif" : "webp";
    const avatar = author.avatar ? cdn+"/avatars/"+author.id+"/"+author.avatar+"."+ext+"?size=128" : cdn+"/embed/avatars/"+index+".png";
    const text = content.replace(/<@!?(\d+)>/g, (tag, uid) => {
        const user = mentions.find(person => person.id === uid);
        return user ? "@"+(user.global_name || user.username) : tag;
    });
    const files = attachments.map(({ url, filename, content_type, description }) => ({ url, filename, content_type, description }));
    for (const sticker of sticker_items || []) files.push({ url: cdn+"/stickers/"+sticker.id+(sticker.format_type === 4 ? ".gif" : ".png"), filename: sticker.name, content_type: "image/png" });
    return { id, name: author.global_name || author.username, avatar, text, timestamp, edited: !!edited_timestamp, files, embeds, link: "https://discord.com/channels/"+server+"/"+channel+"/"+id };
}

export default {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);
        if (request.headers.get("Origin") !== origin) return new Response(null, { status: 403, headers: { "Cache-Control": "no-store" } });
        const visitor = await env.VISITOR_LIMIT.limit({ key: request.headers.get("CF-Connecting-IP") });
        if (!visitor.success) return throttled(60);
        const before = url.searchParams.get("before");
        if (request.method !== "GET" || url.pathname !== "/messages") return new Response(null, { status: 404, headers });
        if (before !== null && !/^\d{17,20}$/.test(before)) return new Response(null, { status: 400, headers });
        url.search = before ? "?before="+before : "";
        const cached = await caches.default.match(url.href);
        if (cached) return cached;
        const upstream = await env.DISCORD_LIMIT.limit({ key: channel });
        if (!upstream.success) return throttled(10);
        const endpoint = "https://discord.com/api/v10/channels/"+channel+"/messages?limit=25"+(before ? "&before="+before : "");
        const response = await fetch(endpoint, { headers: { Authorization: "Bot "+env.DISCORD_TOKEN, "User-Agent": "DiscordBot (https://samllea1.com, 1.0)" } });
        if (response.status === 429) return throttled(response.headers.get("Retry-After") || 10);
        if (!response.ok) return Response.json({ error: "Discord unavailable" }, { status: 502, headers });
        const messages = await response.json();
        const next = messages.length === 25 ? messages.at(-1).id : null;
        const feed = Response.json({ posts: messages.map(post), next }, { headers: { ...headers, "Cache-Control": "public, max-age=30" } });
        ctx.waitUntil(caches.default.put(url.href, feed.clone()));
        return feed;
    }
};
