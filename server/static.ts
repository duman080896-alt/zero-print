import express, { type Express } from "express";
import fs from "fs";
import path from "path";
import { getMetaForPath, getProductMeta } from "@shared/seoMeta";
import { isKnownPath, REDIRECTS, PRODUCT_PATH } from "./seo-routes";
import { ensureProductsLoaded, getProducts, getProductById, type Product } from "./productSync";
import { buildProductJsonLd, buildCategoryBreadcrumbJsonLd, productImage } from "./productSeo";
const faqSchemas: Record<string,string> = {"/uslugi/vyshivka":"<script type=\"application/ld+json\">{\"@context\":\"https://schema.org\",\"@type\":\"FAQPage\",\"mainEntity\":[{\"@type\":\"Question\",\"name\":\"Сколько стоит вышивка логотипа на одежде?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Цена зависит от тиража, сложности логотипа и количества цветов. Ориентировочно: от 1 500 ₸ за изделие при заказе 10–49 шт, от 500 ₸ при тираже 50–499 шт и от 350 ₸ при заказе от 500 шт. Точную стоимость рассчитываем по вашему макету за 30 минут.\"}},{\"@type\":\"Question\",\"name\":\"От какого количества можно заказать вышивку?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"От 10 штук. Оптовый тираж — от 50 штук, большие партии — со скидкой до 30%.\"}},{\"@type\":\"Question\",\"name\":\"Сколько времени занимает изготовление?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Стандартный срок — 5–7 рабочих дней после утверждения макета. Срочный заказ — от 3 рабочих дней.\"}},{\"@type\":\"Question\",\"name\":\"Можно ли сделать вышивку на спецодежде?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Да, это одно из ключевых направлений. Вышивка выдерживает более 100 стирок и сложные условия, поэтому идеальна для спецодежды: жилетов, курток, комбинезонов.\"}},{\"@type\":\"Question\",\"name\":\"Вы делаете вышивку на кепках, футболках и поло?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Да. Вышиваем на кепках, футболках, поло, худи, свитшотах, куртках, рубашках, жилетах и сумках. Можем работать с вашими изделиями или пошить одежду с нуля.\"}},{\"@type\":\"Question\",\"name\":\"Чем вышивка лучше печати?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Вышивка держится весь срок службы изделия — не выцветает и не смывается, тогда как печать выдерживает 20–60 стирок. Выглядит дороже и статуснее.\"}},{\"@type\":\"Question\",\"name\":\"Что такое 3D-вышивка?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Это объёмная вышивка, при которой логотип выступает над тканью. Эффектнее всего смотрится на кепках и поло. Стоит от 550 ₸ за изделие.\"}},{\"@type\":\"Question\",\"name\":\"Сколько стоит оцифровка логотипа?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"При заказе от 50 изделий — бесплатно. При меньшем тираже — от 5 000 ₸. Готовый файл остаётся у вас навсегда.\"}},{\"@type\":\"Question\",\"name\":\"Можно заказать пробный образец перед тиражом?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Да. При заказе от 200 штук делаем одно пробное изделие бесплатно.\"}},{\"@type\":\"Question\",\"name\":\"Вы работаете с юрлицами? Есть договор и НДС?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Да, работаем официально с юрлицами и ИП. Договор, счёт, акт и счёт-фактура с НДС.\"}},{\"@type\":\"Question\",\"name\":\"Доставляете в другие города Казахстана?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Да. Производство в Алматы, доставляем по всему Казахстану — Астана, Шымкент, Караганда, Актобе и другие города.\"}}]}</script>",
"/uslugi/poshiv":"<script type=\"application/ld+json\">{\"@context\":\"https://schema.org\",\"@type\":\"FAQPage\",\"mainEntity\":[{\"@type\":\"Question\",\"name\":\"Нужно ли предоставлять лекала и выкройки?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Нет. Разрабатываем лекала и технический дизайн бесплатно по вашему ТЗ: достаточно описать изделие или показать пример.\"}},{\"@type\":\"Question\",\"name\":\"Какой минимальный заказ?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Шьём от 10 штук. Оптовый тираж — от 50 штук, на него действует скидка 15%.\"}},{\"@type\":\"Question\",\"name\":\"Сколько стоит пошив с нанесением логотипа?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Пошив и нанесение (вышивка или печать) считаем вместе — цена зависит от ткани, тиража и размера логотипа. Напишите нам, и менеджер пришлёт точный расчёт в коммерческом предложении.\"}},{\"@type\":\"Question\",\"name\":\"Какие ткани используете?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Кулирная гладь, пике, футер, френч терри, флис, софтшелл, плащевые и смесовые ткани, шерпа, тайвек и другие. Подберём ткань под ваш бюджет и условия носки или закупим по вашему ТЗ.\"}},{\"@type\":\"Question\",\"name\":\"Шьёте ли зимнюю и летнюю спецодежду?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Да, это одно из основных направлений. Летняя спецодежда: рабочие костюмы, халаты, сигнальные жилеты, фартуки. Зимняя: утеплённые куртки, полукомбинезоны, утеплённые жилеты. Комбинезоны любого кроя шьём по вашему ТЗ, со светоотражающими полосами и логотипом компании.\"}},{\"@type\":\"Question\",\"name\":\"Сколько времени занимает пошив?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Срок зависит от тиража и сложности изделия — его фиксируем в коммерческом предложении и договоре до старта производства.\"}},{\"@type\":\"Question\",\"name\":\"Можно ли сначала отшить образец?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Да. Перед запуском тиража согласовываем образец, чтобы вы проверили посадку, ткань и качество нанесения.\"}},{\"@type\":\"Question\",\"name\":\"Вы работаете с юридическими лицами?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Да. Договор, счёт на оплату, счёт-фактура, акт выполненных работ — предоставляем полный пакет закрывающих документов.\"}},{\"@type\":\"Question\",\"name\":\"Доставляете в другие города Казахстана?\",\"acceptedAnswer\":{\"@type\":\"Answer\",\"text\":\"Да. Производство находится в Алматы, готовые тиражи отправляем транспортными компаниями в Астану, Шымкент, Караганду, Актобе и другие города.\"}}]}</script>"};


// Значения подставляются в атрибуты content="…": название товара может содержать кавычки.
// «$» тоже заменяем: в строке замены String.replace он означает подстановку ($&, $1).
function escapeAttr(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\$/g, "&#36;");
}

function isBot(userAgent: string): boolean {
  return /googlebot|yandexbot|yandex|bingbot|duckduckbot|baiduspider|twitterbot|linkedinbot|whatsapp|telegrambot|vkshare|facebot/i.test(userAgent);
}

export function serveStatic(app: Express) {
  const distPath = path.resolve(__dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(`Could not find the build directory: ${distPath}, make sure to build the client first`);
  }

  app.use((req, res, next) => {
    const acceptsWebP = req.headers.accept?.includes("image/webp");
    if (!acceptsWebP) return next();
    const ext = path.extname(req.path).toLowerCase();
    if (![".png", ".jpg", ".jpeg"].includes(ext)) return next();
    const webpPath = path.join(distPath, req.path.replace(/\.(png|jpg|jpeg)$/i, ".webp"));
    // Vary: Accept — по одному адресу разные форматы; кэши не должны отдать WebP браузеру без его поддержки.
    res.setHeader("Vary", "Accept");
    if (fs.existsSync(webpPath)) {
      res.setHeader("Content-Type", "image/webp");
      res.setHeader("Cache-Control", "public, max-age=31536000");
      return res.sendFile(webpPath);
    }
    next();
  });

  app.use(express.static(distPath, {
    maxAge: "1y",
    etag: true,
    lastModified: true,
    setHeaders: (res, filePath) => {
      if (filePath.endsWith(".html")) {
        res.setHeader("Cache-Control", "no-cache");
      }
    },
  }));

  const htmlPath = path.resolve(distPath, "index.html");
  const htmlTemplate = fs.readFileSync(htmlPath, "utf-8");

  // HTML страниц услуг, подготовленный при сборке (script/build.ts → prerender).
  const prerenderPath = path.resolve(distPath, "..", "prerender.json");
  const prerendered: Record<string, string> = fs.existsSync(prerenderPath)
    ? JSON.parse(fs.readFileSync(prerenderPath, "utf-8"))
    : {};

  // Несуществующий товар — 404. Пока каталог не загружен (первые секунды после
  // перезапуска или база недоступна), считаем товар существующим: иначе Google
  // получил бы 404 на настоящие карточки и начал выкидывать их из индекса.
  // product — данные карточки для мета и разметки, если каталог загружен.
  async function lookupProduct(pathname: string): Promise<{ exists: boolean; product?: Product }> {
    const m = pathname.match(PRODUCT_PATH);
    if (!m) return { exists: true };
    try {
      await ensureProductsLoaded();
    } catch {
      return { exists: true };
    }
    if (getProducts().length === 0) return { exists: true };
    const product = getProductById(m[1]);
    return { exists: Boolean(product), product };
  }

  app.use("/{*path}", async (req, res) => {
    const u = new URL(req.originalUrl || "/", "http://local");
    const raw = u.pathname;
    const pathname = raw.length > 1 ? raw.replace(/\/+$/, "") : raw;
    const lower = pathname.toLowerCase();
    const target = REDIRECTS[pathname] || REDIRECTS[lower];
    if (target) return res.redirect(301, target);
    // /Catalog → /catalog. Адреса товаров не трогаем: ID чувствительны к регистру (артикулы вида 655401S).
    if (pathname !== lower && !PRODUCT_PATH.test(pathname) && isKnownPath(lower)) return res.redirect(301, lower + (u.search || ""));
    if (pathname !== raw && isKnownPath(pathname)) return res.redirect(301, pathname + (u.search || ""));
    const { exists: known, product }: { exists: boolean; product?: Product } =
      isKnownPath(pathname) ? await lookupProduct(pathname) : { exists: false };
    const pathMeta = getMetaForPath(pathname, u.searchParams.toString());
    const meta = product ? { ...pathMeta, ...getProductMeta(product) } : pathMeta;
    const title = escapeAttr(meta.title);
    const description = escapeAttr(meta.description);
    const noindex = !known || /^\/(kp|cart|account|manager|landing)/.test(pathname);
    let result = htmlTemplate
      .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
      .replace(/<meta name="description" content=".*?"/, `<meta name="description" content="${description}"`)
      .replace(/<link rel="canonical" href=".*?"/, `<link rel="canonical" href="${meta.canonical}"`)
      .replace(/<meta property="og:title" content=".*?"/, `<meta property="og:title" content="${title}"`)
      .replace(/<meta property="og:description" content=".*?"/, `<meta property="og:description" content="${description}"`)
      .replace(/<meta name="twitter:title" content=".*?"/, `<meta name="twitter:title" content="${title}"`)
      .replace(/<meta name="twitter:description" content=".*?"/, `<meta name="twitter:description" content="${description}"`)
      .replace(/<meta property="og:url" content=".*?"/, `<meta property="og:url" content="${meta.canonical}"`);
    if (!product && pathMeta.ogImage) {
      result = result.replace(/<meta (property="og:image"|name="twitter:image") content=".*?"/g, (_m, attr) => `<meta ${attr} content="${escapeAttr(pathMeta.ogImage!)}"`);
    }
    if (noindex) result = result.replace("</head>", '<meta name="robots" content="noindex,nofollow" />\n</head>');
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    const __faq = faqSchemas[pathname]; if (__faq && !prerendered[pathname]?.includes("FAQPage")) result = result.replace("</head>", __faq + "</head>");
    if (product) {
      const image = productImage(product);
      if (image) result = result.replace(/<meta (property="og:image"|name="twitter:image") content=".*?"/g, (_m, attr) => `<meta ${attr} content="${escapeAttr(image)}"`);
      result = result.replace("</head>", () => buildProductJsonLd(product) + "\n</head>");
    }
    if (pathname === "/catalog") {
      const crumbs = buildCategoryBreadcrumbJsonLd(u.searchParams.get("category") || "");
      if (crumbs) result = result.replace("</head>", () => crumbs + "\n</head>");
    }
    const body = known ? prerendered[pathname] : undefined;
    if (body) result = result.replace('<div id="root"></div>', () => `<div id="root" data-prerendered>${body}</div>`);
    if (!known) result = result.replace(/<link rel="canonical"[^>]*>/, "");
    res.status(known ? 200 : 404).send(result);
  });
}
