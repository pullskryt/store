"use client";
import React, { useEffect, useState } from "react";
import {
  Search,
  UserRound,
  Store,
  Flower2,
  Sparkles,
  Plus,
  X,
  Send,
  Music,
  Smartphone,
  Gift,
  Terminal,
  Languages,
  Palette,
  Type,
  Shuffle,
  AudioLines,
  ChevronRight,
  Package,
  MessageCircle,
  Download,
  Check,
  Sun,
  Moon,
} from "lucide-react";
import seed from "./projects.json";
const server = import.meta.env.VITE_STORE_SERVER || "";
const official = "офф проект";
const items = seed.map((p, i) => ({
  ...p,
  id: p.name,
  art: ["plane", "cube", "bot"][i],
  Icon: [
    Music,
    Smartphone,
    Gift,
    Terminal,
    Languages,
    Palette,
    Type,
    Shuffle,
    AudioLines,
  ][i - 3],
  i,
}));
export default function Home() {
  const [db, set] = useState<any>({
      projects: [],
      marks: [],
      labels: [],
      comments: [],
    }),
    [tab, T] = useState(0),
    [modal, M] = useState(""),
    [id, I] = useState(""),
    [search, S] = useState(""),
    [err, E] = useState(""),
    [busy, B] = useState(false),
    [dark, D] = useState(false);
  const open = (v: string) => {
    save("");
    E("");
    M(v);
  };
  function pageRequest(f: FormData) {
    f.set("session", sessionStorage.getItem("store.session") || "");
    return fetch(server + "/api", {
      method: "POST",
      body: f,
      credentials: "omit",
    });
  }
  async function download(id: string, name: string) {
    const f = new FormData();
    f.set("act", "read");
    f.set("download", id);
    const r = await pageRequest(f);
    if (!r.ok) {
      E("Не удалось скачать файл");
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(await r.blob());
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }
  async function refresh() {
    const read = new FormData();
    read.set("act", "read");
    const r = server
      ? await pageRequest(read)
      : await fetch(server + "/api", { cache: "no-store" });
    if (!r.ok) throw Error("Не удалось загрузить магазин");
    set(await r.json());
  }
  async function send(
    act: string,
    props: any = {},
    form?: HTMLFormElement,
    next = modal,
  ) {
    B(true);
    E("");
    try {
      const f = new FormData(form);
      Object.entries({ act, id, ...props }).forEach(([k, v]) =>
        f.set(k, String(v)),
      );
      const r = server
        ? await pageRequest(f)
        : await fetch(server + "/api", {
            method: "POST",
            headers: { "x-store": "1" },
            body: f,
          });
      if (!r.ok) throw Error((await r.json()).error);
      if (server && act === "login") {
        const { session } = await r.json();
        if (!session) throw Error("Не удалось войти");
        sessionStorage.setItem("store.session", session);
      }
      if (server && act === "logout")
        sessionStorage.removeItem("store.session");
      await refresh();
      form?.reset();
      open(next);
      if (act === "replace") save("Файл обновлён");
    } catch (e: any) {
      E(e.message || "Ошибка соединения");
      if (act === "login") M("login");
    } finally {
      B(false);
    }
  }
  useEffect(() => {
    D(localStorage.theme === "dark");
    if (location.hash.startsWith("#login=")) {
      const proof = location.hash.slice(7);
      history.replaceState(null, "", location.pathname);
      send("login", { proof }, undefined, "profile");
    } else refresh().catch((e) => E(e.message));
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") open("");
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const tags = (p: any) =>
    db.marks.filter((m: any) => m.id === p.id).map((m: any) => m.label);
  const all: any[] = [...items, ...db.projects],
    p = all.find((o) => o.id === id);
  const currentFile =
    db.releases?.find((r: any) => r.id === id)?.file || p?.file;
  const [saved, save] = useState("");
  const list = all.filter(
    (o) =>
      (o.url || o.status === "ok") &&
      (tab ? !o.url : o.url || tags(o).includes(official)) &&
      [o.name, o.description, o.category, ...tags(o)]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const select = (o: any) => {
    I(o.id);
    open("detail");
  };
  const add = () => open(db.name ? "add" : "login");
  const row = (o: any) => {
    const Icon = o.Icon || Package;
    return (
      <button className="row" key={o.id} onClick={() => select(o)}>
        <i className={"i" + ((o.i || 0) % 5)}>
          <Icon />
        </i>
        <span>
          <b>{o.name}</b>
          <small>
            {o.status === "pending"
              ? "На проверке"
              : o.status === "reject"
                ? "Отклонён"
                : o.description}
          </small>
        </span>
        <ChevronRight size={19} />
      </button>
    );
  };
  const form = (act: string, title: string) => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send(act, {}, e.currentTarget);
      }}
    >
      <input
        required
        name="name"
        maxLength={act === "label" ? 28 : 1000}
        placeholder={title}
      />
      <button disabled={busy} aria-label={title}>
        <Send size={18} />
      </button>
    </form>
  );
  const login = (
    <button className="filled" onClick={() => open("login")}>
      <UserRound size={19} />
      Войти
    </button>
  );
  return (
    <main className={dark ? "dark" : ""}>
      <header>
        <button
          className="brand"
          onClick={() => {
            T(0);
            S("");
          }}
        >
          <img src="./favicon.svg" alt="" />
          S1mclick
        </button>
        <button
          className="round"
          aria-label="Поиск"
          onClick={() => open("search")}
        >
          <Search />
        </button>
        <button
          className="round"
          aria-label="Сменить тему"
          onClick={() => {
            localStorage.theme = dark ? "light" : "dark";
            D(!dark);
          }}
        >
          {dark ? <Sun /> : <Moon />}
        </button>
        {db.name ? (
          <button className="filled" onClick={() => open("profile")}>
            <UserRound size={18} />
            {db.name}
          </button>
        ) : (
          login
        )}
      </header>
      <article>
        <h1>
          Projects for <em>your use</em>
        </h1>
        <nav>
          {["S1mclick's Store", "Store"].map((n, i) => (
            <button
              key={i}
              aria-pressed={tab === i}
              onClick={() => {
                T(i);
                S("");
              }}
            >
              {i ? <Store /> : <Flower2 />}
              {n}
            </button>
          ))}
        </nav>
        {err && !modal && <p role="alert">{err}</p>}
        {search && (
          <button className="chip" onClick={() => S("")}>
            {search} <X size={16} />
          </button>
        )}
        {list.some((o) => o.major) && (
          <>
            <h2>
              <Sparkles />
              Главные проекты
            </h2>
            <section>
              {list
                .filter((o) => o.major)
                .map((o) => (
                  <button
                    key={o.id}
                    className={"card c" + o.i}
                    onClick={() => select(o)}
                  >
                    <img src={"./" + o.art + ".svg"} alt="" />
                    <div>
                      <h3>
                        {o.name}
                        <ChevronRight />
                      </h3>
                      <p>
                        {
                          [
                            "Рабочий стол с виджетами и чатами на базе exteraGram.",
                            "Набор визуальных эффектов для Minecraft.",
                            "Конструктор Telegram-ботов. Сейчас в разработке.",
                          ][o.i]
                        }
                      </p>
                      <small>{o.category}</small>
                    </div>
                  </button>
                ))}
            </section>
          </>
        )}
        <h2>
          {tab
            ? "Проекты сообщества"
            : search
              ? "Результаты поиска"
              : "Другие проекты"}
          {(tab || db.owner) && (
            <button className="filled" onClick={add}>
              <Plus />
              Добавить
            </button>
          )}
        </h2>
        <aside>{list.filter((o) => !o.major).map(row)}</aside>
        {!list.length && (
          <div className="empty">
            <Package size={38} />
            <h3>{search ? "Ничего не найдено" : "Здесь пока нет проектов"}</h3>
            {!search && (
              <p>Предложите свой open source проект для публикации.</p>
            )}
          </div>
        )}
        <footer>
          <a href="https://t.me/plugns1m">Telegram · @plugns1m</a>
        </footer>
      </article>
      {modal && (
        <div
          className="shade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) open("");
          }}
        >
          <div role="dialog" aria-modal="true" className="dialog">
            <button
              className="close"
              aria-label="Закрыть"
              onClick={() => open("")}
            >
              <X />
            </button>
            {modal === "search" && (
              <>
                <h3>Поиск в магазине</h3>
                <input
                  autoFocus
                  value={search}
                  placeholder="Название или категория"
                  onChange={(e) => S(e.target.value)}
                />
                {list.map(row)}
                {!list.length && <p>Ничего не найдено</p>}
              </>
            )}
            {modal === "login" && (
              <>
                <h3>Вход через Telegram</h3>
                <p>
                  Нажмите «Старт» в чате с @fgx52bot и откройте одноразовую
                  ссылку. При первом входе создастся профиль с вашим именем.
                </p>
                <a
                  className="filled"
                  href="https://t.me/fgx52bot?start=store"
                  target="_blank"
                  rel="noreferrer"
                >
                  <Send />
                  Открыть Telegram
                </a>
              </>
            )}
            {modal === "profile" && (
              <>
                <h3>{db.name}</h3>
                <p>{db.owner ? "Создатель магазина" : "Профиль Telegram"}</p>
                <button className="filled" onClick={add}>
                  <Plus />
                  Добавить проект
                </button>
                <button onClick={() => send("logout", {}, undefined, "")}>
                  Выйти
                </button>
                <h4>{db.owner ? "Заявки и публикации" : "Мои проекты"}</h4>
                {db.projects.map(row)}
                {!db.projects.length && "Заявок пока нет"}
              </>
            )}
            {modal === "add" && (
              <>
                <h3>Новый проект</h3>
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    send("submit", {}, e.currentTarget, "profile");
                  }}
                >
                  <input
                    required
                    name="name"
                    placeholder="Название"
                    maxLength={60}
                  />
                  <textarea
                    required
                    name="description"
                    placeholder="Что делает проект?"
                    maxLength={3000}
                  />
                  <input
                    required
                    type="url"
                    name="github"
                    placeholder="https://github.com/user/repo"
                  />
                  <label>
                    Файл проекта · до 40 МБ
                    <input required name="file" type="file" />
                  </label>
                  <button disabled={busy} className="filled">
                    {busy
                      ? "Загрузка…"
                      : db.owner
                        ? "Опубликовать"
                        : "Отправить на проверку"}
                  </button>
                </form>
              </>
            )}
            {modal === "detail" && p && (
              <>
                <h3>{p.name}</h3>
                <small>
                  {p.author || "S1mclick"} · {p.category || "Open source"}
                </small>
                <p>{p.description}</p>
                {tags(p).map((t: string) => (
                  <span className="chip" key={t}>
                    {t}
                  </span>
                ))}
                <div className="actions">
                  {p.url ? (
                    <a
                      className="filled"
                      href={p.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Send />
                      Пост в Telegram
                    </a>
                  ) : (
                    <a href={p.github} target="_blank" rel="noreferrer">
                      GitHub
                    </a>
                  )}
                  {currentFile && (
                    <a
                      className="filled"
                      onClick={(e) => {
                        if (server && p.status && p.status !== "ok") {
                          e.preventDefault();
                          download(p.id, currentFile);
                        }
                      }}
                      href={server + "/api?file=" + encodeURIComponent(p.id)}
                    >
                      <Download />
                      {currentFile}
                    </a>
                  )}
                </div>
                {db.owner && (
                  <details className="replace">
                    <summary>
                      {currentFile ? "Заменить файл" : "Прикрепить файл"}
                    </summary>
                    <form
                      className="stack"
                      onSubmit={(e) => {
                        e.preventDefault();
                        save("");
                        send("replace", {}, e.currentTarget);
                      }}
                    >
                      <label>
                        Файл проекта · до 40 МБ
                        <input required name="file" type="file" />
                      </label>
                      <button className="filled" disabled={busy}>
                        {busy ? "Загрузка…" : "Сохранить файл"}
                      </button>
                    </form>
                  </details>
                )}
                {saved && <p role="status">{saved}</p>}
                {db.owner && p.status === "pending" && (
                  <div className="actions">
                    <button className="filled" onClick={() => send("ok")}>
                      Принять
                    </button>
                    <button
                      onClick={() => send("reject", {}, undefined, "profile")}
                    >
                      Отклонить
                    </button>
                  </div>
                )}
                {(p.url || p.status === "ok") && (
                  <>
                    {db.owner && (
                      <>
                        <h4>Метки</h4>
                        {db.labels
                          .filter((l: string) => !p.url || l !== official)
                          .map((l: string) => (
                            <button
                              className="chip"
                              key={l}
                              onClick={() =>
                                send("mark", {
                                  name: l,
                                  on: +!tags(p).includes(l),
                                })
                              }
                            >
                              {tags(p).includes(l) && <Check />}
                              {l}
                            </button>
                          ))}
                        {form("label", "Новая метка")}
                      </>
                    )}
                    <h4>
                      <MessageCircle size={18} />
                      Комментарии
                    </h4>
                    {db.name ? form("comment", "Ваш комментарий") : login}
                    {db.comments
                      .filter((c: any) => c.id === id)
                      .map((c: any, i: number) => (
                        <p key={i}>
                          <b>{c.name}</b> ·{" "}
                          {new Date(c.created).toLocaleDateString("ru")}
                          <br />
                          {c.body}
                        </p>
                      ))}
                  </>
                )}
              </>
            )}
            {err && <p role="alert">{err}</p>}
          </div>
        </div>
      )}
    </main>
  );
}
