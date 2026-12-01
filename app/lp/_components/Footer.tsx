import Image from "next/image";
import { SITE_RIF } from "@/lib/site";
import ContactForm from "./ContactForm";
import { InstagramIcon, MailIcon, WhatsAppIcon } from "./icons";

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-ink px-6 pt-16 pb-8 md:px-12 md:pt-24">
      <video
        src="/hero.webm"
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-ink/70" />

      <div className="relative">
        <div className="flex justify-center lg:justify-end lg:pr-32">
          <Image
            src="/logo.svg"
            alt="Takariwa Studio"
            width={160}
            height={48}
            unoptimized
            className="h-10 w-auto md:h-14"
          />
        </div>

        <div className="mt-12 flex flex-col gap-10 md:mt-16 lg:flex-row lg:items-start lg:gap-16 lg:pr-[10%]">
          <h2 className="font-display text-[2.75rem] leading-[0.92] text-paper sm:text-[3.5rem] md:text-[5rem] xl:text-[6rem] lg:mt-auto">
            <span className="block">Que tu marca empiece</span>
            <span className="block">a hacer ruido</span>
          </h2>

          <div className="flex w-full flex-col items-start gap-4 lg:w-auto lg:items-end">
            <ContactForm />

            <div className="flex flex-col items-start gap-3 lg:items-end">
              <p className="font-body text-[10px] text-paper uppercase">
                O si prefieres escríbenos directamente a:
              </p>
              <div className="flex flex-wrap gap-2">
                <a
                  className="inline-flex items-center gap-1.5 bg-magenta px-2.5 py-1.5 font-body text-[10px] text-paper uppercase transition-opacity hover:opacity-90"
                  href="https://www.instagram.com/takariwa.studio"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <InstagramIcon className="h-3 w-3" />
                  Instagram ›
                </a>
                <a
                  className="inline-flex items-center gap-1.5 bg-yellow px-2.5 py-1.5 font-body text-[10px] text-ink uppercase transition-opacity hover:opacity-90"
                  href="https://wa.me/584226340416"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <WhatsAppIcon className="h-3 w-3" />
                  WhatsApp ›
                </a>
                <a
                  className="inline-flex items-center gap-1.5 bg-orange px-2.5 py-1.5 font-body text-[10px] text-ink uppercase transition-opacity hover:opacity-90"
                  href="mailto:hola@takariwa.studio"
                >
                  <MailIcon className="h-3 w-3" />
                  Email ›
                </a>
              </div>
            </div>
          </div>
        </div>

        <div
          id="contacto"
          className="mt-16 flex flex-col gap-4 border-t border-paper/20 pt-4 md:mt-24 md:flex-row md:items-center md:justify-between"
        >
          <div className="font-body text-center text-[10px] leading-tight text-paper uppercase md:flex-1 md:text-left">
            <p>Takariwa • Estudio creativo</p>
            <p>Maracay - Aragua</p>
          </div>
          <p className="font-body order-first text-center text-[10px] tracking-[0.14em] text-paper/60 uppercase md:order-none md:flex-none">
            RIF {SITE_RIF}
          </p>
          <nav
            className="flex flex-1 flex-wrap justify-center gap-x-6 gap-y-2 md:justify-end"
            aria-label="Redes sociales"
          >
            <a
              className="font-body text-[10px] text-paper uppercase transition-colors hover:text-yellow"
              href="https://www.instagram.com/takariwa.studio"
              target="_blank"
              rel="noopener noreferrer"
            >
              Instagram
            </a>
            <a
              className="font-body text-[10px] text-paper uppercase transition-colors hover:text-yellow"
              href="https://www.linkedin.com/company/takariwa-studio/"
              target="_blank"
              rel="noopener noreferrer"
            >
              LinkedIn
            </a>
            <a
              className="font-body text-[10px] text-paper uppercase transition-colors hover:text-yellow"
              href="https://www.facebook.com/takariwa.studio"
              target="_blank"
              rel="noopener noreferrer"
            >
              Facebook
            </a>
            <a
              className="font-body text-[10px] text-paper uppercase transition-colors hover:text-yellow"
              href="https://wa.me/584226340416"
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
