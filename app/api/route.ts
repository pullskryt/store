import { env } from "cloudflare:workers";
import seed from "../projects.json";
export const dynamic = "force-dynamic";
const off = "офф проект";
const decode = (s: string) =>
  Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (c) =>
    c.charCodeAt(0),
  );
async function handle(r: Request) {
  const db = env.DB!,
    bucket = env.BUCKET!,
    now = Date.now();
  const q = (s: string, ...v: any[]) => db.prepare(s).bind(...v);
  const all = async (s: string, ...v: any[]) =>
    (await q(s, ...v).all<any>()).results;
  const pages = r.headers.get("origin") === "https://pullskryt.github.io";
  const cors: Record<string, string> = pages
    ? { "Access-Control-Allow-Origin": "https://pullskryt.github.io" }
    : {};
  if (
    r.method === "POST" &&
    !pages &&
    (r.headers.get("origin") !== new URL(r.url).origin ||
      !r.headers.has("x-store"))
  )
    return new Response(null, { status: 403 });
  const data = r.method === "POST" ? await r.formData() : new FormData(),
    get = (n: string) => String(data.get(n) || "").trim(),
    act = get("act"),
    id = get("id"),
    name = get("name");
  const key = pages
    ? get("session")
    : r.headers.get("cookie")?.match(/(?:^|; *)store=([\w-]+)/)?.[1] || "";
  const user = await q(
    "select users.* from users join sessions using(tg) where key=? and expires>?",
    key,
    now,
  ).first<any>();
  const owner = user?.id === 1;
  const json = (data: any, cookie = "") =>
    Response.json(data, {
      headers: {
        ...cors,
        "Cache-Control": "private, no-store",
        ...(!pages && cookie
          ? {
              "Set-Cookie":
                "store=" +
                cookie +
                "; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000",
            }
          : {}),
      },
    });
  const fail = (error = "Действие недоступно") =>
    Response.json({ error }, { status: 400, headers: cors });
  const url = new URL(r.url);
  if (r.method === "GET" || act === "read") {
    const file = url.searchParams.get("file") || get("download");
    if (file) {
      const p = await q(
        "select * from projects where id=? and (status='ok' or tg=? or ?=1)",
        file,
        user?.tg || "",
        +owner,
      ).first<any>();
      const release = await q(
        "select * from releases where id=?",
        file,
      ).first<any>();
      const obj =
        (p || seed.some((x) => x.name === file)) &&
        (await bucket.get(release?.objectKey || file));
      return obj
        ? new Response(obj.body, {
            headers: {
              ...cors,
              "Cache-Control": "private, no-store",
              "Content-Disposition":
                "attachment; filename*=UTF-8''" +
                encodeURIComponent(release?.file || p.file),
              "Content-Type": "application/octet-stream",
              "X-Content-Type-Options": "nosniff",
              "Content-Security-Policy": "sandbox",
            },
          })
        : fail();
    }
    const projects = await all(
      "select projects.id,projects.name,description,github,file,status,users.name as author from projects join users using(tg) where status='ok' or tg=? or ?=1 order by projects.rowid desc",
      user?.tg || "",
      +owner,
    );
    return json({
      name: user?.name,
      owner,
      projects,
      releases: await all(
        "select releases.id,releases.file from releases left join projects on projects.id=releases.id where projects.id is null or status='ok' or tg=? or ?=1",
        user?.tg || "",
        +owner,
      ),
      labels: [
        off,
        ...(await all("select name from labels")).map((x) => x.name),
      ],
      marks: await all("select * from marks"),
      comments: await all(
        "select comments.id,body,created,name from comments join users using(tg) order by created desc",
      ),
    });
  }
  if (act === "login") {
    try {
      const [msg, sig] = get("proof").split(".");
      const pub = await crypto.subtle.importKey(
        "jwk",
        {
          kty: "RSA",
          n: "3eliTksPYn-FM5Iges3XF2lAuhNLbBwT0rI8r_YlSOEMEhjC-acDwYDJ36CxT4BD2ggtn3UteORbcrMlsrHTikShMST6NJqN-vYW4y1exjKGZtGN1lp4ngicyp8TBr1IZpmu-D8KHAhjqG000uCtlAUt7GBswviwB4aNPiy75UeuVZNuQx8Ta3XK0W83H_rphH1SokoWqH32OZuUvOGBB1coUhM0ny9RZGlhNQ4R-soL6vBBYr6ocb3EQEAI1He4Q7FA_dwb5mzv-1TGi46upGSPpJdHPEffSPasb9Zosc9JifV3lLBFhwm5KDbmc7vX-tLN8Us1mqmnvR3a0rds2Q",
          e: "AQAB",
        },
        { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
        false,
        ["verify"],
      );
      if (
        !(await crypto.subtle.verify(
          "RSASSA-PKCS1-v1_5",
          pub,
          decode(sig),
          new TextEncoder().encode(msg),
        ))
      )
        throw Error();
      const [tg, display, t, nonce] = JSON.parse(
        new TextDecoder().decode(decode(msg)),
      );
      if (Math.abs(now - t * 1000) > 300000) throw Error();
      const session = crypto.randomUUID();
      await db.batch([
        q("delete from sessions where expires<?", now),
        q(
          "insert into sessions values(?,?,?)",
          "used" + nonce,
          null,
          now + 600000,
        ),
        q(
          "insert into users(tg,name) values(?,?) on conflict(tg) do update set name=excluded.name",
          tg,
          display,
        ),
        q("insert into sessions values(?,?,?)", session, tg, now + 2592000000),
      ]);
      return json(pages ? { session } : {}, session);
    } catch {
      return fail("Ссылка недействительна. Запросите новую у бота.");
    }
  }
  if (!user) return fail("Войдите через Telegram");
  if (act === "logout") {
    await q("delete from sessions where key=?", key).run();
    return json({}, "out");
  }
  if (act === "submit") {
    const d = get("description"),
      g = get("github"),
      f = data.get("file"),
      uid = crypto.randomUUID();
    if (
      !name ||
      name.length > 60 ||
      !d ||
      d.length > 3000 ||
      !/^https:\/\/github\.com\/[\w-]+\/[\w.-]+\/?$/.test(g) ||
      !(f instanceof File) ||
      !f.size ||
      f.size > 40 * 1024 * 1024
    )
      return fail(
        "Проверьте название, описание, ссылку на репозиторий и файл до 40 МБ",
      );
    const res = await fetch(
      "https://api.github.com/repos/" + g.slice(19).replace(/\/$/, ""),
      { headers: { "User-Agent": "S1mclick-store" } },
    );
    if (!res.ok)
      return fail("Не удалось проверить публичный репозиторий GitHub");
    await bucket.put(uid, f.stream());
    await q(
      "insert into projects values(?,?,?,?,?,?,?)",
      uid,
      user.tg,
      name,
      d,
      g,
      f.name,
      owner ? "ok" : "pending",
    ).run();
    return json({});
  }
  const p = await q("select status from projects where id=?", id).first<any>();
  const original = seed.some((x) => x.name === id);
  if (act === "replace") {
    if (!owner || (!original && !p)) return fail();
    const file = data.get("file");
    if (!(file instanceof File) || !file.size || file.size > 40 * 1024 * 1024)
      return fail("Выберите непустой файл до 40 МБ");
    const objectKey = "releases/" + crypto.randomUUID();
    await bucket.put(objectKey, file.stream());
    await q(
      "insert into releases(id,file,objectKey) values(?,?,?) on conflict(id) do update set file=excluded.file,objectKey=excluded.objectKey",
      id,
      file.name,
      objectKey,
    ).run();
    return json({});
  }
  if (
    act === "comment" &&
    (original || p?.status === "ok") &&
    name &&
    name.length <= 1000
  )
    await q(
      "insert into comments values(?,?,?,?)",
      id,
      user.tg,
      name,
      now,
    ).run();
  else if (!owner) return fail();
  else if (act === "label" && name && name.length <= 28 && name !== off)
    await q("insert or ignore into labels values(?)", name).run();
  else if (["ok", "reject"].includes(act) && p?.status === "pending")
    await q("update projects set status=? where id=?", act, id).run();
  else if (
    act === "mark" &&
    (original || p?.status === "ok") &&
    (name === off ||
      (await q("select name from labels where name=?", name).first()))
  ) {
    await db.batch([
      q("delete from marks where id=? and label=?", id, name),
      ...(get("on") === "1"
        ? [q("insert into marks values(?,?)", id, name)]
        : []),
    ]);
  } else return fail();
  return json({});
}
export { handle as GET, handle as POST };
