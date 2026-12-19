import type { Metadata } from "next";
import { Paragraphes } from "@/components/ui/Paragraphes";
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
import { routing, type Locale } from "@/i18n/routing";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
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
  if (!hasLocale(routing.locales, locale)) notFound();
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
  if (!hasLocale(routing.locales, locale)) notFound();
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

  // Les 4 terroirs sous la carte : grandes cartes photo (format paysage), nom posé sur la photo,
  // phrase courte dessous ; toute la carte est cliquable. Mobile : 2 par ligne.
  const listeTerroirs = (
    <>
      <ul className="grid grid-cols-2 gap-x-space-2 gap-y-space-3 lg:grid-cols-4 lg:gap-x-space-3">
        {terroirPages.map((p, i) => {
          const img = fiches[i].image;
          return (
            <li key={p.key}>
              <Link href={p.href} className="group block">
                <span className="relative block aspect-[4/3] overflow-hidden rounded-carte bg-creme shadow-[0_10px_30px_-14px_rgba(30,30,32,0.45)]">
                  {img ? (
                    <Image
                      src={img.src}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 25vw, 50vw"
                      quality={85}
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      style={img.position ? { objectPosition: img.position } : undefined}
                    />
                  ) : null}
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/3 bg-[linear-gradient(to_top,rgba(20,20,22,0.72),transparent)]" />
                  <span className="absolute inset-x-0 bottom-0 flex items-center gap-space-1 p-space-2">
                    <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-rond ring-2 ring-blanc/80" style={{ backgroundColor: `var(--color-${terroirs[p.key].color})` }} />
                    <span className="text-[1.0625rem] font-bold leading-tight text-blanc sm:text-[1.25rem]">{p.label}</span>
                  </span>
                </span>
                <span className="mt-space-1 block text-[0.9375rem] leading-snug text-gris-chaud group-hover:text-anthracite sm:text-[1rem]">{t(`terroirsCartes.${p.key}`)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link href={nav.terroirHub.href} className="mt-space-3 inline-flex min-h-11 items-center gap-1 text-sur-titre-petit text-anthracite underline decoration-or underline-offset-4 hover:text-bronze">
        {t("terroirsCta")} <span aria-hidden="true">→</span>
      </Link>
    </>
  );

  // Alternance blanc / crème clair, quelles que soient les sections affichées.
  const sections = ["mag", "degustations", ...(portraits.length ? ["portraits"] : []), "pepites", "pro", "calendrier"] as const;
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

  // Texte d'ouverture : les 2 premiers paragraphes, puis la suite (placée après les boutons sur mobile).
  const blocsIntro = (a.hero.intro ?? t("heroIntro")).split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
  const introDebut = blocsIntro.slice(0, 2).join("\n\n");
  const introSuite = blocsIntro.slice(2).join("\n\n");
  // Signature : mène à « Notre démarche » quand la page est publiée.
  const signature = demarche ? (
    <Link href="/notre-demarche" className="hover:text-anthracite">
      {t("heroSignature")}
    </Link>
  ) : (
    t("heroSignature")
  );

  return (
    <>
      {/* 1. Ouverture, sur fond clair : le texte de Julien à gauche, la carte vidéo cliquable à droite
          (dans un cadre arrondi, sans fondu), puis les 4 terroirs. Sur mobile : le texte, puis la carte.
          L'image fixe de la carte s'affiche tout de suite ; la vidéo démarre après le chargement de la page.
          Titre et texte : Studio (Accueil > Ouverture) ; sinon les textes par défaut. */}
      <section aria-labelledby="accueil-titre" className="relative overflow-hidden bg-creme-clair">
        {/* Fond : une photo de vignes ensoleillée (Studio : Accueil > Ouverture > photo), bien visible.
            Le voile crème est seulement derrière la colonne de texte, pour la lisibilité. */}
        {a.hero.image && (
          <div aria-hidden="true" className="absolute inset-0">
            <Image src={a.hero.image.src} alt="" fill sizes="100vw" priority quality={85} className="object-cover" style={a.hero.image.position ? { objectPosition: a.hero.image.position } : undefined} />
          </div>
        )}
        <div className="relative mx-auto grid max-w-7xl items-center gap-space-3 px-space-2 pb-space-3 pt-space-2 sm:px-space-4 sm:pt-space-3 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:gap-space-4">
          <div className="rounded-carte bg-creme-clair/[0.93] px-space-2 py-space-2 shadow-[0_10px_40px_-20px_rgba(30,30,32,0.35)] sm:p-space-4 lg:px-space-4 lg:py-space-3">
            {a.hero.surTitre && <p className="mb-space-2 text-sur-titre text-bronze">{a.hero.surTitre}</p>}
            <h1 id="accueil-titre" className="text-balance text-titre-post lg:text-[2.5rem] lg:leading-[1.12] xl:text-[2.75rem]">
              {a.hero.titre ?? t("heroTitre")}
            </h1>
            {/* Sur ordinateur : tout le texte et la signature au-dessus des boutons.
                Sur mobile : les 2 premiers paragraphes, puis les boutons, puis la suite (voir plus bas). */}
            <div className="mt-space-2 max-w-xl">
              <Paragraphes texte={introDebut} espace="mt-space-1" className="text-[1.0625rem] leading-relaxed text-anthracite/90" />
              {introSuite && (
                <div className="mt-space-1 hidden lg:block">
                  <Paragraphes texte={introSuite} espace="mt-space-1" className="text-[1.0625rem] leading-relaxed text-anthracite/90" />
                </div>
              )}
            </div>
            <p className={`mt-space-1 text-[1.5rem] italic text-bronze ${introSuite ? "hidden lg:block" : ""}`}>{signature}</p>
            <div className="mt-space-3 flex flex-col gap-space-1 sm:flex-row sm:flex-wrap">
              <ButtonLink href={{ pathname: nav.particuliers[0].href, hash: "organiser" }}>{a.heroCtaDegustation ?? t("heroCtaDegustation")}</ButtonLink>
              {demarche && (
                <ButtonLink href="/notre-demarche" variant="secondaire">
                  {t("heroCtaDemarche")}
                </ButtonLink>
              )}
            </div>
            {introSuite && (
              <div className="mt-space-3 max-w-xl border-t border-or/30 pt-space-3 lg:hidden">
                <Paragraphes texte={introSuite} espace="mt-space-1" className="text-[1.0625rem] leading-relaxed text-anthracite/90" />
                <p className="mt-space-1 text-[1.5rem] italic text-bronze">{signature}</p>
              </div>
            )}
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
              clair
            />
          </div>
        </div>
        <div className="relative bg-creme-clair">
          <div className="mx-auto max-w-7xl px-space-2 py-space-4 sm:px-space-4">{listeTerroirs}</div>
        </div>
      </section>

      {/* 2. Le Mag du Champagne, juste après les cartes des terroirs */}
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

      <Chiffres items={chiffres} />

      {/* Les 4 cartes des terroirs sont maintenant dans la liste de la section vidéo, plus haut
          (elles restent sur la page Les terroirs de l'Aube). */}

      {/* 3. Dégustations privées : section immersive, bien repérable */}
      <Section id="degustations-privees" fond={fond("degustations")}>
        <div className="grid items-center gap-space-4 lg:grid-cols-[1.15fr_1fr] lg:gap-space-5">
          <Photo image={a.degustationImage} ratio="4/3" sizes="(min-width: 1024px) 55vw, 100vw" quality={85} placeholder="sobre" placeholderText={t("photoAVenir")} />
          <div>
            <LineIcon name="degustation" size={32} className="text-or" />
            <h2 className="mt-space-2 text-titre-section sm:text-[2.25rem]">{a.degustationTitre ?? t("degustTitre")}</h2>
            <p className="mt-space-2 text-accroche">{a.degustationAccroche ?? t("degustAccroche")}</p>
            <p className="mt-space-2 text-[1.0625rem] text-gris-chaud">{a.degustationTexte ?? t("degustTexte")}</p>
            <p className="mt-space-3 border-l-2 border-or pl-space-2 text-[1.25rem] font-bold italic text-bronze">{t("degustSignature")}</p>
            {/* Les deux boutons côte à côte, de même hauteur et alignés (empilés sur mobile, même largeur). */}
            <div className="mt-space-4 flex flex-col gap-space-1 sm:flex-row sm:items-stretch">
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
      <Section id="pepites" fond={fond("pepites")}>
        {/* Texte et bouton à gauche, photo (bouteilles ou verres, sans visage) à droite. */}
        <div className={`grid items-center gap-space-4 ${a.pepitesImage ? "lg:grid-cols-2 lg:gap-space-5" : ""}`}>
          <div>
            <p className="text-sur-titre text-bronze">{t("pepitesSurTitre")}</p>
            <h2 id="pepites-titre" className="mt-space-1 text-titre-section sm:text-[2rem]">{a.pepitesTitre ?? t("pepitesTitre")}</h2>
            <div className="mt-space-2 max-w-xl">
              <Paragraphes texte={a.pepitesIntro ?? t("pepitesIntro")} className="text-[1.0625rem] text-gris-chaud" />
            </div>
            <div className="mt-space-3">
              <CatalogueDialog variant="secondaire" />
            </div>
          </div>
          {a.pepitesImage && <Photo image={a.pepitesImage} ratio="3/2" sizes="(min-width: 1024px) 50vw, 100vw" />}
        </div>
        {cuvees.length > 0 && (
          <ul className={`mt-space-4 grid gap-space-4 sm:grid-cols-2 ${cuvees.length >= 3 ? "lg:grid-cols-3" : ""} ${cuvees.length === 1 ? "mx-auto max-w-md sm:grid-cols-1" : ""}`}>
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
      </Section>

      {/* 6. Espace Pro & Entreprises */}
      <Section id="pro" fond={fond("pro")} surTitre={t("proSurTitre")} titre={t("proTitre")} intro={t("proIntro")}>
        <div className="grid gap-space-3 md:grid-cols-2">
          {(
            [
              ["proCarte", "tarif", nav.pro[0].href],
              ["entCarte", "coffret", nav.entreprises.href],
            ] as const
          ).map(([k, icone, href]) => (
            <div key={k} className="flex flex-col rounded-carte border border-filet bg-blanc p-space-3 sm:p-space-4">
              <LineIcon name={icone} size={32} className="text-or" />
              <h3 className="mt-space-2 text-[1.5rem] font-bold leading-tight">{t(`${k}Titre`)}</h3>
              <p className="mt-space-1 flex-1 text-gris-chaud">{t(`${k}Texte`)}</p>
              <ButtonLink href={href} variant="secondaire" className="mt-space-3 self-start">
                {t(`${k}Cta`)}
              </ButtonLink>
            </div>
          ))}
        </div>
        {/* Appel aux vignerons : une phrase et un bouton discret, bien visibles. */}
        <div className="mt-space-4 flex flex-col items-center justify-center gap-space-2 text-center sm:flex-row">
          <p className="text-[1.125rem] font-bold">{t("proVigneronsAppel")}</p>
          <ButtonLink href={nav.pro[1].href} variant="secondaire">
            {tNav("proVignerons")} <span aria-hidden="true">→</span>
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
        <div className="vitrail relative overflow-hidden rounded-carte border border-filet px-space-3 py-space-5 text-center sm:px-space-5">
          <div className="relative mx-auto max-w-2xl rounded-carte bg-creme-clair/90 px-space-3 py-space-4 sm:px-space-5">
            <h2 className="text-titre-section sm:text-[2rem]">{t("finalTitre")}</h2>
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
