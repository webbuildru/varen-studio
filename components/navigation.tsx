"use client";

import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { navigation } from "@/content/navigation";

export function Monogram({ size = 29 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3 7h8l10.1 26h2.3L35 7h-8m-9 0h5M8 7l11 28"
        stroke="currentColor"
        strokeWidth="1.55"
      />
      <path d="M2.5 36h33" stroke="currentColor" strokeWidth=".75" />
    </svg>
  );
}

export function Header() {
  const path = usePathname();
  const home = path === "/";
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  function close() {
    dialog.current?.close();
  }
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1051px)");
    const resize = () => {
      if (query.matches) dialog.current?.close();
    };
    query.addEventListener("change", resize);
    return () => query.removeEventListener("change", resize);
  }, []);
  return (
    <header className={`site-header ${home ? "over-hero" : ""}`}>
      <div className="header-inner">
        <a href="/" className="wordmark" aria-label="VAREN STUDIO — на главную">
          <Monogram />
          <span>
            VAREN<span className="wordmark-studio"> STUDIO</span>
          </span>
        </a>
        <nav className="desktop-nav" aria-label="Основная навигация">
          {navigation.map(([name, href]) => (
            <a
              key={href}
              href={href}
              aria-current={path.startsWith(href) ? "page" : undefined}
            >
              {name}
              {name === "Контакты" && <ArrowUpRight size={13} />}
            </a>
          ))}
        </nav>
        <button
          className="menu-trigger"
          type="button"
          ref={trigger}
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => {
            dialog.current?.showModal();
            setOpen(true);
          }}
        >
          Меню <Menu size={19} />
        </button>
      </div>
      <dialog
        ref={dialog}
        id="mobile-nav"
        className="mobile-nav"
        aria-label="Главное меню"
        onClose={() => {
          setOpen(false);
          trigger.current?.focus();
        }}
      >
        <div className="mobile-heading">
          <a
            href="/"
            onClick={close}
            className="wordmark"
            aria-label="VAREN STUDIO — на главную"
          >
            <Monogram />
            VAREN STUDIO
          </a>
          <button
            type="button"
            className="icon-button"
            onClick={close}
            aria-label="Закрыть меню"
          >
            <X />
          </button>
        </div>
        <nav aria-label="Мобильная навигация">
          {navigation.map(([name, href]) => (
            <a
              key={href}
              href={href}
              onClick={close}
              aria-current={path.startsWith(href) ? "page" : undefined}
            >
              {name}
              <ArrowUpRight size={19} />
            </a>
          ))}
        </nav>
      </dialog>
    </header>
  );
}
