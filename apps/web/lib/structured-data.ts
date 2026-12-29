import { PATHS, SITE } from "@/config/site"
import { createI18n } from "./messages"
import { QUESTIONS } from "./questions"
import { site } from "./site-env"

const absolute = (path: string) => new URL(path, site.SITE_URL).href

export const homeData = (hasChannel: boolean) => {
  const { t } = createI18n("uk")
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: SITE.name,
        url: absolute(PATHS.home),
        description: SITE.tagline,
        applicationCategory: "SocialNetworkingApplication",
        operatingSystem: "Any",
        inLanguage: ["uk", "en"],
        offers: { "@type": "Offer", price: 0, priceCurrency: "UAH" },
      },
      {
        "@type": "FAQPage",
        mainEntity: QUESTIONS.filter(id => id !== "remove" || hasChannel).map(id => ({
          "@type": "Question",
          name: t(`faq.${id}Q`),
          acceptedAnswer: { "@type": "Answer", text: t(`faq.${id}A`) },
        })),
      },
    ],
  }
}

export const breadcrumbs = (trail: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [{ name: SITE.name, path: PATHS.home }, ...trail].map(({ name, path }, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: absolute(path),
  })),
})
