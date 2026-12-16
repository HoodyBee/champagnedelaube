import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TerroirsVideo } from "@/components/home/TerroirsVideo";
import { VIDEO_ACCUEIL } from "@/lib/video-accueil";
import { SocialIcon } from "@/components/icons/SocialLinks";
import { MagCard } from "@/components/mag/MagCard";
import { CatalogueDialog } from "@/components/selection/CatalogueDialog";
import { ButtonLink } from "@/components/ui/Button";
import { Chiffres } from "@/components/ui/Chiffres";
import { LineIcon } from "@/components/ui/LineIcon";
import { Photo } from "@/components/ui/Photo";
import { SanityImage as Image } from "@/components/ui/SanityImage";
import { Section } from "@/components/ui/Section";
import { getPathname, Link } from "@/i18n/navigation";
import { pageMetadata, SITE_URL, withSlash } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { terroirs } from "@/lib/brand";
import { getRubriqueLabels, withDates } from "@/lib/mag";
import { notreDemarchePubliee } from "@/lib/notre-demarche";
import { nav, terroirPages } from "@/lib/site";
import { CalendrierAccueil } from "@/components/calendrier/CalendrierAccueil";
import { dateDuJourParis, getCalendrierVue } from "@/lib/calendrier-serveur";
import { CATEGORIES_CALENDRIER, getAccueil, getArticles, getCuvees, getSlugArticleMarronnier, getTerroir } from "@/sanity/content";
import { getReglages } from "@/sanity/queries";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "home" });
  const a = await getAccueil(locale);
  return pageMetadata({ locale, href: "/", seo: a.seo, title: t("metaTitle"), description: t("metaDescription"), image: a.hero.image });
}

/**
 * Accueil, en magazine. Hiérarchie : les terroirs et l'identité, les dégustations privées,
 * les vignerons (portraits), la sélection (secondaire, progressive), l'espace pro, Le Mag,
 * puis un dernier appel au contact. Une marque de découverte, pas une boutique.
 * Les sections sans contenu publié se replient proprement (aucun contenu inventé).
 */
export default async function Accueil({ params }: PageProps<"/[locale]">) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const tNav = await getTranslations("nav");
  const tMag = await getTranslations("mag");
  const tLegal = await getTranslations("legal");
  const tSel = await getTranslations("selection");
  const tCal = await getTranslations("calendrier");
  const [calendrier, slugMarronnier, aujourdhui, demarche] = await Promise.all([getCalendrierVue(locale), getSlugArticleMarronnier(), dateDuJourParis(), notreDemarchePubliee()]);
  const [a, reglages, cuvees, articles, labels, ...fiches] = await Promise.all([
    getAccueil(locale),
    getReglages(),
    getCuvees(locale, { accueil: true }),
    getArticles(locale),
    getRubriqueLabels(locale),
    ...terroirPages.map((p) => getTerroir(p.key, locale)),
  ]);

  const chiffres = a.chiffres.length
    ? a.chiffres
    : (["vignoble", "appellations", "pinot", "degustation"] as const).map((k) => ({
        valeur: t(`chiffres.${k}.valeur`),
        label: t(`chiffres.${k}.label`),
      }));
  const portraits = withDates(articles.filter((x) => x.rubriques.includes("portraits")), locale).slice(0, 3);
  const dejaVus = new Set(portraits.map((p) => p.slug));
  const derniers = withDates(articles.filter((x) => !dejaVus.has(x.slug)), locale).slice(0, 3);

  // Liste des terroirs de la section vidéo : petite photo ronde (celle de la page du terroir), nom,
  // phrase courte et flèche ; le tout cliquable. Texte crème et or sur le fond sombre.
  const listeTerroirs = (
    <>
      <ul className="grid gap-x-space-4 border-t border-creme/15 pt-space-2 sm:grid-cols-2 lg:grid-cols-4 lg:pt-space-3">
        {terroirPages.map((p, i) => {
          const img = fiches[i].image;
          return (
            <li key={p.key}>
              <Link href={p.href} className="group flex items-center gap-space-2 py-space-1 lg:py-0">
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-rond ring-2 ring-offset-2 ring-offset-[#112033]" style={{ ["--tw-ring-color" as string]: `var(--color-${terroirs[p.key].color})` }}>
                  {img ? (
                    <Image src={img.src} alt="" fill sizes="48px" className="object-cover" style={img.position ? { objectPosition: img.position } : undefined} />
                  ) : null}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-bold leading-snug text-creme group-hover:text-or">{p.label}</span>
                  <span className="text-[0.875rem] leading-snug text-creme/75">{t(`terroirsCartes.${p.key}`)}</span>
                </span>
                <span aria-hidden="true" className="text-or transition-transform group-hover:translate-x-0.5">→</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link href={nav.terroirHub.href} className="mt-space-3 inline-flex min-h-11 items-center gap-1 text-sur-titre-petit text-or underline decoration-or/60 underline-offset-4 hover:text-creme">
        {t("terroirsCta")} <span aria-hidden="true">→</span>
      </Link>
    </>
  );

  // Alternance blanc / crème clair, quelles que soient les sections affichées.
  const sections = ["degustations", ...(portraits.length ? ["portraits"] : []), "pepites", "pro", "mag", "calendrier"] as const;
  const fond = (id: (typeof sections)[number]) => (sections.indexOf(id) % 2 === 1 ? "chaude" : "blanc");

  // Données structurées : l'organisation et son activité locale à Troyes.
  // Adresse du siège saisie dans le Studio (Réglages), ex. « rue Carré, 10000 Troyes » : rue et code postal.
  const [rue, villeCp] = (reglages.adresseSiege ?? "").split(",").map((x) => x.trim());
  const cp = /\b(\d{5})\b/.exec(villeCp ?? "")?.[1];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": ["Organization", "LocalBusiness"],
    "@id": `${SITE_URL}/#organisation`,
    name: "Champagne de l'Aube",
    description: t("metaDescription"),
    url: `${SITE_URL}/`,
    logo: { "@type": "ImageObject", url: `${SITE_URL}/brand/logos/logo-empile-rond-bandeau.png`, width: 3000, height: 3000 },
    image: `${SITE_URL}/brand/logos/logo-empile-rond-bandeau.png`,
    email: reglages.email,
    address: {
      "@type": "PostalAddress",
      ...(rue && cp ? { streetAddress: rue, postalCode: cp } : {}),
      addressLocality: "Troyes",
      addressRegion: "Aube",
      addressCountry: "FR",
    },
    contactPoint: reglages.email
      ? { "@type": "ContactPoint", contactType: "customer service", email: reglages.email, url: `${SITE_URL}${withSlash(getPathname({ href: "/contact", locale }))}`, availableLanguage: ["fr", "en"] }
      : undefined,
    areaServed: [
      { "@type": "AdministrativeArea", name: "Aube" },
      { "@type": "Country", name: "France" },
    ],
    sameAs: [reglages.instagramUrl, reglages.facebookUrl].filter(Boolean),
  };

  return (
    <>
      {/* 1. Ouverture : le texte, puis la carte vidéo des terroirs en grand (elle se charge après le texte).
          Sur ordinateur, côte à côte ; sur mobile, le texte puis la carte juste dessous.
          Titre et texte : Studio (Accueil > Ouverture) ; sinon les textes par défaut. */}
      <section aria-labelledby="accueil-titre" className="bg-[linear-gradient(180deg,#0D1929_0%,#112033_55%,#121C28_100%)] text-creme [&_:focus-visible]:outline-or">
        <div className="mx-auto grid max-w-[1440px] items-center gap-space-4 px-space-2 pb-space-3 pt-space-4 sm:px-space-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)] lg:gap-space-5 lg:pb-space-4 lg:pt-space-5 xl:px-space-5">
          <div>
            {a.hero.surTitre && <p className="mb-space-2 text-sur-titre text-or">{a.hero.surTitre}</p>}
            <h1 id="accueil-titre" className="text-balance text-[2.375rem] font-bold leading-[1.08] text-creme sm:text-[3rem] xl:text-[3.5rem]">
              {a.hero.titre ?? t("heroTitre")}
            </h1>
            <p className="mt-space-3 max-w-xl text-[1.0625rem] leading-relaxed text-creme/85 sm:text-[1.1875rem]">{a.hero.intro ?? t("heroIntro")}</p>
            {/* Signature : mène à « Notre démarche » quand la page est publiée. */}
            <p className="mt-space-2 text-[1.5rem] italic text-or">
              {demarche ? (
                <Link href="/notre-demarche" className="hover:text-champagne">
                  {t("heroSignature")}
                </Link>
              ) : (
                t("heroSignature")
              )}
            </p>
            <div className="mt-space-4 flex flex-col gap-space-1 sm:flex-row sm:flex-wrap">
              <ButtonLink href={{ pathname: nav.particuliers[0].href, hash: "organiser" }} variant="clair">
                {a.heroCtaDegustation ?? t("heroCtaDegustation")}
              </ButtonLink>
              {demarche && (
                <ButtonLink href="/notre-demarche" variant="contourClair">
                  {t("heroCtaDemarche")}
                </ButtonLink>
              )}
            </div>
          </div>
          <div>
            <TerroirsVideo
              video={VIDEO_ACCUEIL.video}
              poster={VIDEO_ACCUEIL.poster}
              alt={t("videoAlt")}
              terroirs={terroirPages.map((p) => ({ key: p.key, label: p.label, url: withSlash(getPathname({ href: p.href, locale })), color: `var(--color-${terroirs[p.key].color})` }))}
              troyes={{ label: t("videoTroyes"), url: withSlash(getPathname({ href: "/champagne-troyes", locale })) }}
              textes={{ revoir: t("videoRevoir"), consigne: t("videoConsigne"), voir: t.raw("videoVoir") as string }}
              prioritaire
            />
          </div>
        </div>
        {/* Les 4 terroirs, avec leur photo ronde, sous la carte. */}
        <div className="mx-auto max-w-[1440px] px-space-2 pb-space-4 sm:px-space-4 lg:pb-space-5 xl:px-space-5">{listeTerroirs}</div>
      </section>

      <Chiffres items={chiffres} />

      {/* Les 4 cartes des terroirs sont maintenant dans la liste de la section vidéo, plus haut
          (elles restent sur la page Les terroirs de l'Aube). */}

      {/* 3. Dégustations privées : section immersive, bien repérable */}
      <Section id="degustations-privees" fond={fond("degustations")}>
        <div className="grid items-center gap-space-4 lg:grid-cols-[1.4fr_1fr] lg:gap-[96px]">
          <Photo image={a.degustationImage} ratio="4/3" sizes="(min-width: 1024px) 60vw, 100vw" placeholder="sobre" placeholderText={t("photoAVenir")} />
          <div>
            <LineIcon name="degustation" size={32} className="text-or" />
            <h2 className="mt-space-2 text-titre-section sm:text-[2.25rem]">{a.degustationTitre ?? t("degustTitre")}</h2>
            <p className="mt-space-2 text-accroche">{a.degustationAccroche ?? t("degustAccroche")}</p>
            <p className="mt-space-2 text-[1.0625rem] text-gris-chaud">{a.degustationTexte ?? t("degustTexte")}</p>
            <p className="mt-space-3 border-l-2 border-or pl-space-2 text-[1.25rem] font-bold italic text-bronze">{t("degustSignature")}</p>
            <div className="mt-space-4 flex flex-col gap-space-1 sm:flex-row sm:flex-wrap">
              <ButtonLink href={{ pathname: nav.particuliers[0].href, hash: "organiser" }}>{t("degustCta")}</ButtonLink>
              <ButtonLink href={nav.particuliers[0].href} variant="secondaire">
                {t("degustCtaSecondaire")}
              </ButtonLink>
            </div>
          </div>
        </div>
      </Section>

      {/* 4. Rencontres et portraits : seulement si des portraits sont publiés dans Le Mag */}
      {portraits.length > 0 && (
        <Section id="portraits" fond={fond("portraits")} surTitre={t("portraitsSurTitre")} titre={t("portraitsTitre")} intro={t("portraitsIntro")}>
          <ul className="grid gap-space-4 sm:grid-cols-2 lg:grid-cols-3">
            {portraits.map((x) => (
              <li key={x.slug}>
                <MagCard article={x} labels={labels} lire={tMag("lire")} sponsored={tLegal("sponsored")} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* 5. « Recevez notre sélection » : section secondaire, sobre. Les cuvées publiées dans Sanity
          (Cuvées) s'affichent ici dès qu'il y en a ; sinon, introduction, lien et bouton seuls. */}
      <Section id="pepites" fond={fond("pepites")} align="gauche" surTitre={t("pepitesSurTitre")} titre={a.pepitesTitre ?? t("pepitesTitre")} intro={a.pepitesIntro ?? t("pepitesIntro")}>
        {cuvees.length > 0 && (
          <ul className={`grid gap-space-4 sm:grid-cols-2 ${cuvees.length >= 3 ? "lg:grid-cols-3" : ""} ${cuvees.length === 1 ? "mx-auto max-w-md sm:grid-cols-1" : ""}`}>
            {cuvees.slice(0, 3).map((c) => (
              <li key={c.id}>
                <article className="group relative flex h-full flex-col">
                  <div className="overflow-hidden rounded-carte">
                    <Photo image={c.photo} ratio="4/5" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
                  </div>
                  <p className="mt-space-2 text-sur-titre-petit text-bronze">{[c.domaine, c.village].filter(Boolean).join(" · ")}</p>
                  <h3 className="mt-1 text-[1.375rem] font-bold leading-tight">{c.nom}</h3>
                  {c.histoire && <p className="mt-space-1 text-gris-chaud">{c.histoire}</p>}
                  {c.vigneronSlug && (
                    <Link
                      href={{ pathname: "/vignerons/[slug]", params: { slug: c.vigneronSlug } }}
                      className="mt-auto inline-flex items-center gap-space-1 pt-space-2 text-sur-titre-petit text-anthracite after:absolute after:inset-0 group-hover:text-bronze"
                    >
                      {tSel("decouvrirDomaine")} <span aria-hidden="true">→</span>
                    </Link>
                  )}
                </article>
              </li>
            ))}
          </ul>
        )}
        <div className={`flex flex-col items-start gap-space-2 sm:flex-row sm:items-center sm:gap-space-3 ${cuvees.length ? "mt-space-4" : ""}`}>
          <CatalogueDialog variant="secondaire" />
        </div>
      </Section>

      {/* 6. Espace Pro & Entreprises */}
      <Section id="pro" fond={fond("pro")} surTitre={t("proSurTitre")} titre={t("proTitre")} intro={t("proIntro")}>
        <div className="grid gap-space-4 md:grid-cols-2 lg:gap-[96px]">
          {(
            [
              ["proCarte", "tarif", nav.pro[0].href],
              ["entCarte", "coffret", nav.entreprises.href],
            ] as const
          ).map(([k, icone, href]) => (
            <div key={k} className="flex flex-col border-t border-or/50 pt-space-3">
              <LineIcon name={icone} size={32} className="text-or" />
              <h3 className="mt-space-2 text-[1.5rem] font-bold leading-tight">{t(`${k}Titre`)}</h3>
              <p className="mt-space-1 flex-1 text-gris-chaud">{t(`${k}Texte`)}</p>
              <ButtonLink href={href} variant="secondaire" className="mt-space-3 self-start">
                {t(`${k}Cta`)}
              </ButtonLink>
            </div>
          ))}
        </div>
        <p className="mt-space-3 text-center">
          <Link href={nav.pro[1].href} className="text-bronze underline underline-offset-4">
            {tNav("proVignerons")}
          </Link>
        </p>
      </Section>

      {/* 7. Le Mag du Champagne */}
      <Section id="le-mag" fond={fond("mag")} surTitre={t("magSurTitre")} titre={t("magTitre")} intro={t("magIntro")}>
        {derniers.length > 0 && (
          <ul className="grid gap-space-4 sm:grid-cols-2 lg:grid-cols-3">
            {derniers.map((x) => (
              <li key={x.slug}>
                <MagCard article={x} labels={labels} lire={tMag("lire")} sponsored={tLegal("sponsored")} />
              </li>
            ))}
          </ul>
        )}
        <div className={`text-center ${derniers.length ? "mt-space-4" : ""}`}>
          <ButtonLink href={nav.mag.href} variant="secondaire">
            {t("magCta")}
          </ButtonLink>
        </div>
      </Section>

      {/* 7 bis. Le calendrier : mes événements et les journées du marronnier, qui se répondent */}
      {calendrier.length > 0 && (
        <Section id="calendrier" fond={fond("calendrier")} align="gauche" surTitre={tCal("accueilSurTitre")} titre={tCal("accueilTitre")} intro={tCal("accueilIntro")}>
          <CalendrierAccueil
            dates={calendrier}
            locale={locale}
            aujourdhuiServeur={aujourdhui}
            hrefTout={
              slugMarronnier
                ? withSlash(getPathname({ href: { pathname: "/[article]", params: { article: slugMarronnier } }, locale }))
                : withSlash(getPathname({ href: "/le-mag", locale }))
            }
            textes={{
              categories: Object.fromEntries(CATEGORIES_CALENDRIER.map((c) => [c, tCal(`categories.${c}`)])) as Record<(typeof CATEGORIES_CALENDRIER)[number], string>,
              precedent: tCal("precedent"),
              suivant: tCal("suivant"),
              prochaines: tCal("prochaines"),
              voirTout: tCal("voirTout"),
              aucuneProchaine: tCal("aucuneProchaine"),
              legende: tCal("legende"),
              aConfirmer: tCal("aConfirmer"),
              fermer: tCal("fermer"),
            }}
          />
        </Section>
      )}

      {/* 8. Dernier appel : le motif vitrail, en décor discret */}
      <Section id="contact">
        <div className="vitrail relative overflow-hidden rounded-carte px-space-3 py-space-5 text-center sm:px-space-5 lg:py-[96px]">
          <div className="relative mx-auto max-w-2xl rounded-carte bg-creme-clair/90 px-space-3 py-space-4 sm:px-space-5">
            <h2 className="text-titre-section sm:text-[2rem] lg:text-[2.5rem]">{t("finalTitre")}</h2>
            <p className="mx-auto mt-space-2 max-w-xl text-[1.0625rem] text-gris-chaud">{t("finalTexte")}</p>
            <div className="mt-space-3 flex flex-col items-center justify-center gap-space-1 sm:flex-row">
              <ButtonLink href={nav.contact.href}>{t("finalCta")}</ButtonLink>
              <a href={`mailto:${reglages.email}`} className="inline-flex min-h-12 items-center px-space-2 text-bronze underline underline-offset-4">
                {reglages.email}
              </a>
            </div>
            {reglages.instagramUrl && (
              <a
                href={reglages.instagramUrl}
                target="_blank"
                rel="noopener"
                className="mt-space-2 inline-flex min-h-11 items-center gap-space-1 text-sur-titre-petit text-anthracite hover:text-bronze"
              >
                <SocialIcon name="instagram" size={18} />
                {t("instagram")}
              </a>
            )}
          </div>
        </div>
      </Section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
