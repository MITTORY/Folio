(() => {
  "use strict";

  const root = document.documentElement;
  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // ---------- Header, progress, mobile navigation ----------
  const header = $("#siteHeader");
  const progressBar = $("#progressBar");
  const menuToggle = $("#menuToggle");
  const mobileNav = $("#mobileNav");
  let ticking = false;

  function onScroll() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (header) header.classList.toggle("scrolled", scrollTop > 24);
    if (progressBar) progressBar.style.width = (max > 0 ? Math.min(1, scrollTop / max) * 100 : 0) + "%";
    ticking = false;
  }
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(onScroll);
  }, { passive: true });
  onScroll();

  function closeMenu() {
    if (!menuToggle || !mobileNav) return;
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Открыть меню");
    mobileNav.classList.remove("open");
  }
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener("click", () => {
      const open = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!open));
      menuToggle.setAttribute("aria-label", open ? "Открыть меню" : "Закрыть меню");
      mobileNav.classList.toggle("open", !open);
    });
    $$("a", mobileNav).forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });
    document.addEventListener("click", (event) => {
      if (!mobileNav.classList.contains("open")) return;
      if (!mobileNav.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
    });
  }

  // ---------- Scroll reveal ----------
  const revealItems = $$(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("in-view"));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -45px 0px" });
    revealItems.forEach((item) => revealObserver.observe(item));
  }

  // ---------- Animated counters ----------
  const counters = $$("[data-count]");
  function animateCounter(el) {
    const target = Number(el.dataset.count);
    if (!Number.isFinite(target)) return;
    if (reduceMotion) { el.textContent = String(target); return; }
    const start = performance.now();
    const duration = 1150;
    function tick(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if ("IntersectionObserver" in window) {
    const counterObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.65 });
    counters.forEach((counter) => counterObserver.observe(counter));
  }

  // ---------- Showcase tabs ----------
  const showcaseData = {
    home: {
      num: "01", label: "Главная", window: "FOLIO · ГЛАВНАЯ",
      title: "Всё важное — на одном экране",
      desc: "Любимая библиотека встречает вас сводкой: сколько книг, что читаете сейчас, сколько уже прочитано и что ждёт в избранном.",
      bullets: ["Обзор библиотеки и прогресса", "Продолжить чтение с нужной страницы", "Быстрые переходы к коллекциям"]
    },
    library: {
      num: "02", label: "Библиотека", window: "FOLIO · БИБЛИОТЕКА",
      title: "Каталог, в котором всё под рукой",
      desc: "Обложки, авторы, серии, жанры и статусы собраны в одном каталоге. Переключайтесь между карточками и табличным списком, а выбранные книги оценивайте, меняйте им статус или добавляйте в коллекцию одной группой.",
      bullets: ["Карточки и табличный список", "Поиск, фильтры и сортировка по колонкам", "Массовые действия с выбранными книгами"]
    },
    shelf: {
      num: "03", label: "Книжная полка", window: "FOLIO · ПОЛКА",
      title: "Полка, которую хочется рассматривать",
      desc: "Объёмные книги и корешки, тёплый свет, четыре типа подсветки и три механизма прокрутки. У каждой из восьми тем — собственная палитра полки: стены, дерево, светильники и прокрутка.",
      bullets: ["8 тематических палитр полки", "4 типа подсветки", "3 механизма прокрутки"]
    },
    typography: {
      num: "04", label: "Тема и шрифт", window: "FOLIO · ТЕМА И ШРИФТ",
      title: "Ваш шрифт. Ваш размер.",
      desc: "Выберите одну из восьми тем, гарнитуру и масштаб текста. Изменения применяются сразу — от заголовков до подписей, карточек и книжной полки.",
      bullets: ["8 тем с палитрой для полки", "Установленные шрифты с кириллицей", "Размер текста 85–130%"]
    }
  };
  const showcaseTabs = $$(".showcase-tab");
  const showcaseSlides = $$(".showcase-slide");
  const showcasePanel = $("#showcasePanel");
  let activeTab = "home";
  function selectTab(name, focus = false) {
    if (!showcaseData[name] || name === activeTab) return;
    activeTab = name;
    const data = showcaseData[name];
    showcaseTabs.forEach((tab) => {
      const on = tab.dataset.tab === name;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on && focus) tab.focus({ preventScroll: true });
    });
    showcaseSlides.forEach((img) => img.classList.toggle("is-active", img.dataset.slide === name));
    $("#showcaseKicker").textContent = data.num + " · " + data.label;
    $("#showcaseTitle").textContent = data.title;
    $("#showcaseDesc").textContent = data.desc;
    $("#showcaseWindowTitle").textContent = data.window;
    const list = $("#showcaseBullets");
    list.innerHTML = "";
    data.bullets.forEach((text) => {
      const li = document.createElement("li");
      li.textContent = text;
      list.appendChild(li);
    });
    if (!reduceMotion && showcasePanel && showcasePanel.animate) {
      showcasePanel.animate(
        [{ opacity: 0.25, transform: "translateY(9px)" }, { opacity: 1, transform: "translateY(0)" }],
        { duration: 420, easing: "cubic-bezier(.2,.7,.2,1)" }
      );
    }
  }
  showcaseTabs.forEach((tab) => {
    tab.addEventListener("click", () => selectTab(tab.dataset.tab));
    tab.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const current = showcaseTabs.indexOf(tab);
      const next = (current + (event.key === "ArrowRight" ? 1 : -1) + showcaseTabs.length) % showcaseTabs.length;
      selectTab(showcaseTabs[next].dataset.tab, true);
    });
  });

  // ---------- Theme switcher ----------
  const themes = {
    warm: { name: "Тёплая", desc: "Тёплый уголь и латунь — фирменная тема Folio.", color: "#0d0b09" },
    light: { name: "Светлая", desc: "Пергамент, тёмные чернила и медный акцент. Лучше для дневного света.", color: "#f6f1e7" },
    dark: { name: "Тёмная", desc: "Нейтральный графит и холодный серебристый акцент.", color: "#0b0b0d" },
    forest: { name: "Лесная", desc: "Глубокий зелёный с шалфейным акцентом — спокойное чтение.", color: "#08100c" },
    ocean: { name: "Океан", desc: "Тёмно-синяя глубина и бирюзовый акцент.", color: "#080d14" },
    sepia: { name: "Сепия", desc: "Тёплая бумага, кофейные чернила и бронзовый акцент.", color: "#f2e8d5" },
    burgundy: { name: "Бордо", desc: "Глубокое вино, пыльная роза и мягкое золото — для вечернего чтения.", color: "#140a0f" },
    meadow: { name: "Луговая", desc: "Светлый луг: молодой шалфей, клевер и тёплый воздух.", color: "#f4f1dd" }
  };
  const themeButtons = $$(".theme-chip");
  const themePreview = $("#themePreview");
  const heroScreenshot = $("#heroScreenshot");
  const themeMeta = $('meta[name="theme-color"]');
  let activeTheme = "warm";

  function screenshotForTheme(theme, shot) {
    const file = shot === "home" ? "dashboard" : shot;
    return "assets/img/screens/" + theme + "/" + file + ".webp";
  }

  function updateInterfaceScreens(theme) {
    if (heroScreenshot) {
      heroScreenshot.src = screenshotForTheme(theme, "home");
      heroScreenshot.alt = "Главная страница Folio — тема «" + themes[theme].name + "»";
    }
    showcaseSlides.forEach((img) => {
      const shot = img.dataset.slide;
      img.src = screenshotForTheme(theme, shot);
    });
  }

  function applyTheme(name, updateAddress = true) {
    if (!themes[name]) return;
    activeTheme = name;
    root.dataset.theme = name;
    themeButtons.forEach((button) => {
      const on = button.dataset.theme === name;
      button.classList.toggle("is-active", on);
      button.setAttribute("aria-checked", String(on));
    });
    if (themePreview) {
      themePreview.src = screenshotForTheme(name, "home");
      themePreview.alt = "Тема оформления «" + themes[name].name + "»";
    }
    updateInterfaceScreens(name);
    const nameEl = $("#themeName");
    const descEl = $("#themeDesc");
    if (nameEl) nameEl.textContent = themes[name].name;
    if (descEl) descEl.textContent = themes[name].desc;
    if (themeMeta) themeMeta.setAttribute("content", themes[name].color);
    if (updateAddress && window.history && window.history.replaceState) {
      const url = new URL(window.location.href);
      url.searchParams.set("theme", name);
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
  }
  themeButtons.forEach((button) => {
    button.addEventListener("click", () => applyTheme(button.dataset.theme));
  });
  const initialTheme = new URLSearchParams(window.location.search).get("theme");
  applyTheme(initialTheme && themes[initialTheme] ? initialTheme : activeTheme, false);

  // ---------- Pointer light, tilt, feature shine ----------
  if (canHover && !reduceMotion) {
    let glowX = window.innerWidth * 0.5;
    let glowY = window.innerHeight * 0.3;
    let glowRaf = 0;
    window.addEventListener("pointermove", (event) => {
      glowX = event.clientX;
      glowY = event.clientY;
      if (glowRaf) return;
      glowRaf = requestAnimationFrame(() => {
        root.style.setProperty("--cx", glowX + "px");
        root.style.setProperty("--cy", glowY + "px");
        glowRaf = 0;
      });
    }, { passive: true });

    const heroVisual = $("#heroVisual");
    const heroFrame = $("#heroFrame");
    if (heroVisual && heroFrame) {
      heroVisual.addEventListener("pointermove", (event) => {
        const rect = heroVisual.getBoundingClientRect();
        const px = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
        const py = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
        heroFrame.style.setProperty("--tilt-y", ((px - 0.5) * 8).toFixed(2));
        heroFrame.style.setProperty("--tilt-x", ((0.5 - py) * 7).toFixed(2));
      });
      heroVisual.addEventListener("pointerleave", () => {
        heroFrame.style.setProperty("--tilt-x", "0");
        heroFrame.style.setProperty("--tilt-y", "0");
      });
    }

    $$(".feature-card").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", ((event.clientX - rect.left) / rect.width * 100).toFixed(1) + "%");
        card.style.setProperty("--my", ((event.clientY - rect.top) / rect.height * 100).toFixed(1) + "%");
      });
    });
  } else {
    const cursorGlow = $("#cursorGlow");
    if (cursorGlow) cursorGlow.style.display = "none";
  }

  // ---------- FAQ: one open item at a time on desktop ----------
  const faqItems = $$(".faq-item");
  faqItems.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (!item.open) return;
      faqItems.forEach((other) => { if (other !== item) other.open = false; });
    });
  });
})();
